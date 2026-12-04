package com.javanix.pinmap.sharing.internal.web;

import com.javanix.pinmap.api.model.ProjectExport;
import com.javanix.pinmap.api.model.Role;
import com.javanix.pinmap.common.ApiMapping;
import com.javanix.pinmap.identity.AccountExportContributor;
import com.javanix.pinmap.pin.ProjectViews;
import com.javanix.pinmap.project.ProjectService;
import com.javanix.pinmap.sharing.internal.SharingService;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The projects block of {@code GET /me/export}: projects, their pins and connections and whether they are shared. It lives in
 * {@code sharing} because that module sits on top of the chain {@code sharing} to {@code pin} to {@code project} and so
 * may see all three. The token of a share link is not exported.
 */
@Component
class ProjectsExport implements AccountExportContributor {

    private final ProjectService projects;
    private final ProjectViews views;
    private final SharingService sharing;

    ProjectsExport(ProjectService projects, ProjectViews views, SharingService sharing) {
        this.projects = projects;
        this.views = views;
        this.sharing = sharing;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProjectExport> projects(UUID userId) {
        // three queries for all the projects, not three per project
        var list = projects.list(userId);
        var links = sharing.findActive(list.stream().map(p -> p.id()).toList());
        return views.withPins(list, Role.OWNER).stream().map(withPins -> {
            var link = links.get(withPins.getProject().getId());
            return new ProjectExport(withPins.getProject(), withPins.getPins(), withPins.getConnections(), link != null)
                    .sharedSince(link == null ? null : ApiMapping.utc(link.getCreatedAt()));
        }).toList();
    }
}
