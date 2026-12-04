package com.javanix.pinmap.project;

import com.javanix.pinmap.api.model.ProjectColor;
import java.time.Instant;
import java.util.UUID;

/** A project as other modules see it. {@code shared} is true while the project has an active share link. */
public record ProjectView(UUID id, UUID userId, String name, ProjectColor color, String description, UUID clonedFromId,
        boolean shared, Instant createdAt, Instant updatedAt) {
}
