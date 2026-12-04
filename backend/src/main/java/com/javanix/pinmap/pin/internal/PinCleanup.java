package com.javanix.pinmap.pin.internal;

import com.javanix.pinmap.project.ProjectDeleted;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** A deleted project takes its pins with it. */
@Component
class PinCleanup {

    private final PinRepository pins;

    PinCleanup(PinRepository pins) {
        this.pins = pins;
    }

    @EventListener
    void on(ProjectDeleted event) {
        pins.deleteAllInProject(event.projectId());
    }
}
