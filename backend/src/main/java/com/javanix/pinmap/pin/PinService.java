package com.javanix.pinmap.pin;

import com.javanix.pinmap.api.model.Pin;
import com.javanix.pinmap.api.model.PinInput;
import com.javanix.portal.web.InvalidRequestException;
import com.javanix.pinmap.common.Limits;
import com.javanix.portal.web.NotFoundException;
import com.javanix.portal.web.RuleViolationException;
import com.javanix.portal.web.ProblemCodes;
import com.javanix.portal.web.Violation;
import com.javanix.pinmap.pin.internal.ConnectionEntity;
import com.javanix.pinmap.pin.internal.ConnectionRepository;
import com.javanix.pinmap.pin.internal.PinCount;
import com.javanix.pinmap.pin.internal.PinEntity;
import com.javanix.pinmap.pin.internal.PinMapping;
import com.javanix.pinmap.pin.internal.PinRepository;
import com.javanix.pinmap.project.ProjectService;
import com.javanix.pinmap.project.ProjectView;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The pins of a project. Every write locks the project row first. Methods that take a user id are scoped by it;
 * {@link #pins}, {@link #counts} and {@link #clone} trust a caller that has already checked access to the project (the
 * owner, or a share token). The connections between pins are in {@code ConnectionService}.
 */
@Service
public class PinService {

    private final PinRepository pins;
    private final ConnectionRepository connections;
    private final ProjectService projects;
    private final Clock clock;
    private final Limits limits;

    PinService(PinRepository pins, ConnectionRepository connections, ProjectService projects, Clock clock, Limits limits) {
        this.pins = pins;
        this.connections = connections;
        this.projects = projects;
        this.clock = clock;
        this.limits = limits;
    }

    public record Upserted(Pin pin, boolean created) {
    }

    /** Creates the pin with the client's id, or replaces its place. */
    @Transactional
    public Upserted upsert(UUID userId, UUID projectId, UUID pinId, PinInput input) {
        projects.requireOwnedForUpdate(userId, projectId);
        var place = input.getPlace();
        var name = place.getName() == null ? "" : place.getName().strip();
        if (name.isEmpty()) {
            throw new InvalidRequestException(List.of(new Violation("place.name", "must not be blank")));
        }

        var existing = pins.findById(pinId).orElse(null);
        if (existing != null && !existing.getProjectId().equals(projectId)) {
            // another project of this user: a conflict; anyone else's project: as if the id did not exist
            if (projects.findOwned(userId, existing.getProjectId()).isPresent()) {
                throw new RuleViolationException(HttpStatus.CONFLICT, "id_conflict");
            }
            throw new NotFoundException();
        }

        if (existing == null) {
            // under the project lock, so the count is exact; repeating a create that succeeded never gets here
            if (pins.countByProjectId(projectId) >= limits.maxPins()) {
                throw new RuleViolationException(HttpStatus.UNPROCESSABLE_ENTITY, ProblemCodes.LIMIT_REACHED);
            }
            var created = pins.saveAndFlush(new PinEntity(pinId, projectId, name, place.getCountryCode(), place.getLat(),
                    place.getLon(), clock.instant()));
            projects.touch(projectId);
            return new Upserted(PinMapping.toApi(created), true);
        }
        if (!existing.sameContent(name, place.getCountryCode(), place.getLat(), place.getLon())) {
            existing.replace(name, place.getCountryCode(), place.getLat(), place.getLon());
            pins.saveAndFlush(existing);
            projects.touch(projectId);
        }
        return new Upserted(PinMapping.toApi(existing), false);
    }

    /**
     * Deletes a pin that has at most one connection (the connection goes with it). A pin with two or more connections
     * joins others together: it is rejected with 409 {@code pin_has_connections} and nothing changes. A pin that is
     * already gone from the (owned) project is not an error: the delete is idempotent.
     */
    @Transactional
    public void delete(UUID userId, UUID projectId, UUID pinId) {
        projects.requireOwnedForUpdate(userId, projectId);
        if (!pins.existsByIdAndProjectId(pinId, projectId)) {
            return;
        }
        if (connections.countAtPin(projectId, pinId) >= 2) {
            throw new RuleViolationException(HttpStatus.CONFLICT, "pin_has_connections");
        }
        pins.deleteInProject(pinId, projectId);
        projects.touch(projectId);
    }

    @Transactional(readOnly = true)
    public List<Pin> pins(UUID projectId) {
        return pins.findByProjectIdOrderByCreatedAtAscIdAsc(projectId).stream().map(PinMapping::toApi).toList();
    }

    /** The pins of several projects in one query, each list in creation order. */
    @Transactional(readOnly = true)
    public Map<UUID, List<Pin>> pinsOf(Collection<UUID> projectIds) {
        var byProject = new HashMap<UUID, List<Pin>>();
        if (!projectIds.isEmpty()) {
            for (var pin : pins.findByProjectIdInOrderByCreatedAtAscIdAsc(projectIds)) {
                byProject.computeIfAbsent(pin.getProjectId(), id -> new ArrayList<>()).add(PinMapping.toApi(pin));
            }
        }
        return byProject;
    }

    @Transactional(readOnly = true)
    public Map<UUID, Integer> counts(Collection<UUID> projectIds) {
        if (projectIds.isEmpty()) {
            return Map.of();
        }
        return pins.countByProjects(projectIds).stream()
                .collect(Collectors.toMap(PinCount::projectId, c -> (int) c.pins()));
    }

    /**
     * Deep copy of the pins and connections of {@code source} into a new project of the user: new ids, the same places,
     * modes and shape (loops included) and the same order. Repeating a request with the same new id returns the project
     * that exists.
     */
    @Transactional
    public ProjectView clone(UUID userId, ProjectView source, UUID newProjectId, String name) {
        // the pins and the connections of the source are read in two queries: hold it for reading meanwhile
        projects.lockSourceForClone(source.id());
        var cloned = projects.createClone(userId, source, newProjectId, name);
        if (cloned.created()) {
            copy(source.id(), newProjectId);
        }
        return cloned.project();
    }

    private void copy(UUID sourceProjectId, UUID newProjectId) {
        // creation times keep the original order, one microsecond apart
        var base = clock.instant();
        var newIds = new HashMap<UUID, UUID>();
        var copies = new ArrayList<PinEntity>();
        var sourcePins = pins.findByProjectIdOrderByCreatedAtAscIdAsc(sourceProjectId);
        for (int i = 0; i < sourcePins.size(); i++) {
            var pin = sourcePins.get(i);
            var id = UUID.randomUUID();
            newIds.put(pin.getId(), id);
            copies.add(new PinEntity(id, newProjectId, pin.getPlaceName(), pin.getCountryCode(), pin.getLat(), pin.getLon(),
                    base.plus(i, ChronoUnit.MICROS)));
        }
        pins.saveAllAndFlush(copies);

        var sourceConnections = connections.findByProjectIdOrderByCreatedAtAscIdAsc(sourceProjectId);
        var connectionCopies = new ArrayList<ConnectionEntity>();
        for (int i = 0; i < sourceConnections.size(); i++) {
            var connection = sourceConnections.get(i);
            connectionCopies.add(new ConnectionEntity(UUID.randomUUID(), newProjectId, newIds.get(connection.getPinAId()),
                    newIds.get(connection.getPinBId()), connection.getTransport(), base.plus(i, ChronoUnit.MICROS)));
        }
        connections.saveAllAndFlush(connectionCopies);
    }
}
