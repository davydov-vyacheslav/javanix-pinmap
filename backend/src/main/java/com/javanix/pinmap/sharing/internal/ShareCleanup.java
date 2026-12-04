package com.javanix.pinmap.sharing.internal;

import com.javanix.pinmap.project.ProjectDeleted;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** A deleted project takes its share links with it. */
@Component
class ShareCleanup {

    private final ShareLinkRepository links;

    ShareCleanup(ShareLinkRepository links) {
        this.links = links;
    }

    @EventListener
    void on(ProjectDeleted event) {
        links.deleteAllInProject(event.projectId());
    }
}
