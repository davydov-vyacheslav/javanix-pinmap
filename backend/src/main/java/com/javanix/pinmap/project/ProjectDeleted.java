package com.javanix.pinmap.project;

import java.util.UUID;

/** Published synchronously before the project row is deleted; the modules that hold data of the project remove it. */
public record ProjectDeleted(UUID projectId, UUID userId) {
}
