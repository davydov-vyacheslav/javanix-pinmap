package com.javanix.pinmap.project;

import com.javanix.pinmap.api.model.ProjectColor;
import com.javanix.portal.web.InvalidRequestException;
import com.javanix.pinmap.common.Limits;
import com.javanix.portal.web.NotFoundException;
import com.javanix.portal.web.RuleViolationException;
import com.javanix.portal.web.ProblemCodes;
import com.javanix.portal.web.Violation;
import com.javanix.pinmap.project.internal.ProjectEntity;
import com.javanix.pinmap.project.internal.ProjectRepository;
import java.time.Clock;
import java.util.EnumMap;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Projects and who may touch them: the published API of the module. Every method that takes a user id is scoped by it,
 * and an id of another user is indistinguishable from an unknown id (404). {@link #findForViewer} is the one unscoped
 * read: the caller must have resolved a share token first.
 */
@Service
public class ProjectService {

    private static final int NAME_MAX = 120;
    private static final int DESCRIPTION_MAX = 2000;

    private final ProjectRepository projects;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final Limits limits;

    ProjectService(ProjectRepository projects, ApplicationEventPublisher events, Clock clock, Limits limits) {
        this.projects = projects;
        this.events = events;
        this.clock = clock;
        this.limits = limits;
    }

    public record Upserted(ProjectView project, boolean created) {
    }

    @Transactional(readOnly = true)
    public List<ProjectView> list(UUID userId) {
        return projects.findByUserIdOrderByUpdatedAtDesc(userId).stream().map(ProjectService::view).toList();
    }

    @Transactional(readOnly = true)
    public ProjectView get(UUID userId, UUID id) {
        return view(projects.findByIdAndUserId(id, userId).orElseThrow(NotFoundException::new));
    }

    @Transactional(readOnly = true)
    public Optional<ProjectView> findOwned(UUID userId, UUID id) {
        return projects.findByIdAndUserId(id, userId).map(ProjectService::view);
    }

    /** Owned project, locked for the rest of the transaction: use before writing anything that belongs to it. */
    @Transactional
    public ProjectView requireOwnedForUpdate(UUID userId, UUID id) {
        return view(projects.lockByIdAndUserId(id, userId).orElseThrow(NotFoundException::new));
    }

    /** Like {@link #requireOwnedForUpdate} but an unknown project, or one of another user, is an empty result, not a 404. */
    @Transactional
    public Optional<ProjectView> findOwnedForUpdate(UUID userId, UUID id) {
        return projects.lockByIdAndUserId(id, userId).map(ProjectService::view);
    }

    /**
     * Records whether the project has an active share link. Called by the sharing module in the transaction that creates or
     * revokes the link, after it has locked the project, so the flag and the link never disagree. It does not count as an
     * edit: the project keeps its place in the list.
     */
    @Transactional
    public void markShared(UUID id, boolean shared) {
        projects.findById(id).filter(row -> row.isShared() != shared).ifPresent(row -> {
            row.markShared(shared);
            projects.saveAndFlush(row);
        });
    }

    /**
     * The project of a clone, locked for reading until the end of the transaction, so that its pins and connections can
     * be read consistently. The caller has already checked access (the owner, or a share token).
     */
    @Transactional
    public ProjectView lockSourceForClone(UUID id) {
        return view(projects.lockSharedById(id).orElseThrow(NotFoundException::new));
    }

    /** A project reached through a share token; the caller has already checked the token. */
    @Transactional(readOnly = true)
    public ProjectView findForViewer(UUID id) {
        return view(projects.findById(id).orElseThrow(NotFoundException::new));
    }

    /**
     * Creates the project with the client's id, or replaces its data (last write wins); identical content changes
     * nothing. A create without a colour gets the next one in turn ({@link #nextColor}); an update without a colour
     * keeps the one the project has.
     */
    @Transactional
    public Upserted upsert(UUID userId, UUID id, String name, String description, ProjectColor color) {
        var cleanName = cleanName(name);
        var cleanDescription = cleanDescription(description);
        var existing = projects.findById(id);
        if (existing.isEmpty()) {
            requireRoomForAnotherProject(userId);
            var chosen = color != null ? color : nextColor(userId);
            var created = projects.saveAndFlush(new ProjectEntity(id, userId, cleanName, chosen.getValue(),
                    cleanDescription, null, clock.instant()));
            return new Upserted(view(created), true);
        }
        var row = existing.get();
        if (!row.getUserId().equals(userId)) {
            throw new NotFoundException();
        }
        var chosen = color != null ? color.getValue() : row.getColor();
        if (!row.getName().equals(cleanName) || !Objects.equals(row.getDescription(), cleanDescription)
                || !row.getColor().equals(chosen)) {
            row.replace(cleanName, chosen, cleanDescription, clock.instant());
            projects.saveAndFlush(row);
        }
        return new Upserted(view(row), false);
    }

    public record Cloned(ProjectView project, boolean created) {
    }

    /**
     * The new, empty project of a clone. Repeating the request with the same id returns the project that exists;
     * an id that belongs to another user is 404, and one that is a different project of the same user is 409.
     */
    @Transactional
    public Cloned createClone(UUID userId, ProjectView source, UUID newId, String name) {
        var existing = projects.findById(newId);
        if (existing.isPresent()) {
            var row = existing.get();
            if (!row.getUserId().equals(userId)) {
                throw new NotFoundException();
            }
            if (!source.id().equals(row.getClonedFromId())) {
                throw new RuleViolationException(HttpStatus.CONFLICT, "id_in_use");
            }
            return new Cloned(view(row), false);
        }
        requireRoomForAnotherProject(userId);
        var cloneName = name == null ? copyName(source.name()) : cleanName(name);
        var created = projects.saveAndFlush(new ProjectEntity(newId, userId, cloneName, nextColor(userId).getValue(),
                source.description(), source.id(), clock.instant()));
        return new Cloned(view(created), true);
    }

    /**
     * Deleting an unknown project, or one of another user, does nothing. The project is locked first, like every other
     * write to it, so that a pin being added at the same moment finishes before the project goes.
     */
    @Transactional
    public void delete(UUID userId, UUID id) {
        if (projects.lockByIdAndUserId(id, userId).isPresent()) {
            events.publishEvent(new ProjectDeleted(id, userId));
            projects.deleteOwned(id, userId);
        }
    }

    /** Marks the project as edited (it is listed most recently updated first). */
    @Transactional
    public void touch(UUID id) {
        projects.touch(id, clock.instant());
    }

    /** The palette colour used by the fewest projects of the user; the first in palette order on a tie. */
    private ProjectColor nextColor(UUID userId) {
        var used = new EnumMap<ProjectColor, Integer>(ProjectColor.class);
        for (var color : ProjectColor.values()) {
            used.put(color, 0);
        }
        for (var project : projects.findByUserIdOrderByUpdatedAtDesc(userId)) {
            used.merge(ProjectColor.fromValue(project.getColor()), 1, Integer::sum);
        }
        var best = ProjectColor.values()[0];
        for (var color : ProjectColor.values()) {
            if (used.get(color) < used.get(best)) {
                best = color;
            }
        }
        return best;
    }

    private void requireRoomForAnotherProject(UUID userId) {
        if (projects.countByUserId(userId) >= limits.maxProjects()) {
            throw new RuleViolationException(HttpStatus.UNPROCESSABLE_ENTITY, ProblemCodes.LIMIT_REACHED);
        }
    }

    private static String copyName(String name) {
        var copy = "Copy of " + name;
        return length(copy) <= NAME_MAX ? copy : copy.substring(0, copy.offsetByCodePoints(0, NAME_MAX)).strip();
    }

    private static String cleanName(String name) {
        var clean = name == null ? "" : name.strip();
        if (clean.isEmpty() || length(clean) > NAME_MAX) {
            throw new InvalidRequestException(List.of(new Violation("name", "must be 1 to " + NAME_MAX + " characters")));
        }
        return clean;
    }

    private static String cleanDescription(String description) {
        if (description == null || description.isBlank()) {
            return null;
        }
        if (length(description) > DESCRIPTION_MAX) {
            throw new InvalidRequestException(
                    List.of(new Violation("description", "must be at most " + DESCRIPTION_MAX + " characters")));
        }
        return description;
    }

    /** Characters as the database counts them (code points), not UTF-16 units: an emoji is one. */
    private static int length(String text) {
        return text.codePointCount(0, text.length());
    }

    private static ProjectView view(ProjectEntity e) {
        return new ProjectView(e.getId(), e.getUserId(), e.getName(), ProjectColor.fromValue(e.getColor()),
                e.getDescription(), e.getClonedFromId(), e.isShared(), e.getCreatedAt(), e.getUpdatedAt());
    }
}
