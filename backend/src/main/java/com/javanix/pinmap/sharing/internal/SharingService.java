package com.javanix.pinmap.sharing.internal;

import com.javanix.pinmap.common.NotFoundException;
import com.javanix.pinmap.project.ProjectService;
import com.javanix.pinmap.project.ProjectView;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** One active link per project; a token is 256 random bits, so it cannot be guessed. */
@Service
public class SharingService {

    private static final int TOKEN_BYTES = 32;

    private final ShareLinkRepository links;
    private final ProjectService projects;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    SharingService(ShareLinkRepository links, ProjectService projects, Clock clock) {
        this.links = links;
        this.projects = projects;
        this.clock = clock;
    }

    /** The active link of the owner's project, created if there is none. */
    @Transactional
    public ShareLinkEntity create(UUID userId, UUID projectId) {
        projects.requireOwnedForUpdate(userId, projectId);
        var link = links.findByProjectIdAndRevokedAtIsNull(projectId)
                .orElseGet(() -> links.saveAndFlush(new ShareLinkEntity(newToken(), projectId, clock.instant())));
        projects.markShared(projectId, true);
        return link;
    }

    @Transactional(readOnly = true)
    public ShareLinkEntity get(UUID userId, UUID projectId) {
        projects.findOwned(userId, projectId).orElseThrow(NotFoundException::new);
        return links.findByProjectIdAndRevokedAtIsNull(projectId).orElseThrow(NotFoundException::new);
    }

    /** The active link of a project the caller has already shown to be the user's, if there is one. */
    @Transactional(readOnly = true)
    public Optional<ShareLinkEntity> findActive(UUID projectId) {
        return links.findByProjectIdAndRevokedAtIsNull(projectId);
    }

    /** The active links of several projects in one query, by project id. */
    @Transactional(readOnly = true)
    public java.util.Map<UUID, ShareLinkEntity> findActive(java.util.Collection<UUID> projectIds) {
        var byProject = new java.util.HashMap<UUID, ShareLinkEntity>();
        if (!projectIds.isEmpty()) {
            links.findByProjectIdInAndRevokedAtIsNull(projectIds).forEach(link -> byProject.put(link.getProjectId(), link));
        }
        return byProject;
    }

    /** Revoking when there is no link, or the project is not the user's, does nothing. The project is locked like in {@link #create}. */
    @Transactional
    public void revoke(UUID userId, UUID projectId) {
        if (projects.findOwnedForUpdate(userId, projectId).isEmpty()) {
            return;
        }
        links.findByProjectIdAndRevokedAtIsNull(projectId).ifPresent(link -> {
            link.revoke(clock.instant());
            links.saveAndFlush(link);
        });
        projects.markShared(projectId, false);
    }

    /** The project behind an active token; an unknown or revoked token is 404. */
    @Transactional(readOnly = true)
    public ProjectView resolve(String token) {
        var link = links.findByTokenAndRevokedAtIsNull(token).orElseThrow(NotFoundException::new);
        return projects.findForViewer(link.getProjectId());
    }

    private String newToken() {
        var bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
