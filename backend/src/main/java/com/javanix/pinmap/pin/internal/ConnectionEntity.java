package com.javanix.pinmap.pin.internal;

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

/** A thread between two different pins of one project. No direction: the pair is stored with {@code pinAId < pinBId}. */
@Entity
@Table(name = "connections")
public class ConnectionEntity implements Persistable<UUID> {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "pin_a_id", nullable = false, updatable = false)
    private UUID pinAId;

    @Column(name = "pin_b_id", nullable = false, updatable = false)
    private UUID pinBId;

    @Column(nullable = false)
    private String transport;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    // A client-chosen id makes Spring Data think the row exists and merge it, which turns two creates that race into two
    // "creates" (the second silently updates the first). Declaring the entity new until it is stored makes the save an
    // INSERT, so the loser of the race fails on the primary key and the caller repeats the call (ConflictRetry).
    @Transient
    private boolean isNew = true;

    protected ConnectionEntity() {
    }

    /** The two pins may come in any order; they are stored in the canonical one. */
    public ConnectionEntity(UUID id, UUID projectId, UUID one, UUID other, String transport, Instant createdAt) {
        this.id = id;
        this.projectId = projectId;
        this.pinAId = lower(one, other);
        this.pinBId = lower(one, other).equals(one) ? other : one;
        this.transport = transport;
        this.createdAt = createdAt;
    }

    /**
     * The canonical order is the order of the uuid text, which equals the order of the uuid bytes that PostgreSQL uses
     * in the check {@code pin_a_id < pin_b_id}. {@link UUID#compareTo} is not the same (it compares signed longs).
     */
    public static UUID lower(UUID one, UUID other) {
        return one.toString().compareTo(other.toString()) < 0 ? one : other;
    }

    public static UUID higher(UUID one, UUID other) {
        return lower(one, other).equals(one) ? other : one;
    }

    @Override
    public UUID getId() {
        return id;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public UUID getPinAId() {
        return pinAId;
    }

    public UUID getPinBId() {
        return pinBId;
    }

    public String getTransport() {
        return transport;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public boolean joins(UUID one, UUID other) {
        return pinAId.equals(lower(one, other)) && pinBId.equals(higher(one, other));
    }

    public void changeTransport(String transport) {
        this.transport = transport;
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
