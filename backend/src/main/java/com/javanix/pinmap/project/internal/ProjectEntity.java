package com.javanix.pinmap.project.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Persistable;

@Entity
@Table(name = "projects")
public class ProjectEntity implements Persistable<UUID> {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String color;

    private String description;

    @Column(name = "cloned_from_id", updatable = false)
    private UUID clonedFromId;

    /** True exactly while the project has an active share link; written only through {@code ProjectService.markShared}. */
    @Column(nullable = false)
    private boolean shared;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    // A client-chosen id makes Spring Data think the row exists and merge it, which turns two creates that race into two
    // "creates" (the second silently updates the first). Declaring the entity new until it is stored makes the save an
    // INSERT, so the loser of the race fails on the primary key and the caller repeats the call (ConflictRetry).
    @Transient
    private boolean isNew = true;

    protected ProjectEntity() {
    }

    public ProjectEntity(UUID id, UUID userId, String name, String color, String description, UUID clonedFromId,
            Instant now) {
        this.id = id;
        this.userId = userId;
        this.name = name;
        this.color = color;
        this.description = description;
        this.clonedFromId = clonedFromId;
        this.createdAt = now;
        this.updatedAt = now;
    }

    @Override
    public UUID getId() {
        return id;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public String getColor() {
        return color;
    }

    public String getDescription() {
        return description;
    }

    public UUID getClonedFromId() {
        return clonedFromId;
    }

    public boolean isShared() {
        return shared;
    }

    public void markShared(boolean shared) {
        this.shared = shared;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    /** Last write wins: the stored data is replaced. */
    public void replace(String name, String color, String description, Instant now) {
        this.name = name;
        this.color = color;
        this.description = description;
        this.updatedAt = now;
    }

    @Override
    public boolean isNew() {
        return isNew;
    }

    @PostLoad
    @PostPersist
    void markStored() {
        isNew = false;
    }
}
