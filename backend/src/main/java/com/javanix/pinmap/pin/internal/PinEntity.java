package com.javanix.pinmap.pin.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;
import org.springframework.data.domain.Persistable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "pins")
public class PinEntity implements Persistable<UUID> {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "place_name", nullable = false)
    private String placeName;

    /** Null for a spot without a city: nothing is guessed. */
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "country_code", length = 2)
    private String countryCode;

    @Column(nullable = false)
    private double lat;

    @Column(nullable = false)
    private double lon;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    // A client-chosen id makes Spring Data think the row exists and merge it, which turns two creates that race into two
    // "creates" (the second silently updates the first). Declaring the entity new until it is stored makes the save an
    // INSERT, so the loser of the race fails on the primary key and the caller repeats the call (ConflictRetry).
    @Transient
    private boolean isNew = true;

    protected PinEntity() {
    }

    public PinEntity(UUID id, UUID projectId, String placeName, String countryCode, double lat, double lon,
            Instant createdAt) {
        this.id = id;
        this.projectId = projectId;
        this.placeName = placeName;
        this.countryCode = countryCode;
        this.lat = lat;
        this.lon = lon;
        this.createdAt = createdAt;
    }

    @Override
    public UUID getId() {
        return id;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public String getPlaceName() {
        return placeName;
    }

    public String getCountryCode() {
        return countryCode;
    }

    public double getLat() {
        return lat;
    }

    public double getLon() {
        return lon;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public boolean sameContent(String placeName, String countryCode, double lat, double lon) {
        return this.placeName.equals(placeName) && Objects.equals(this.countryCode, countryCode) && this.lat == lat
                && this.lon == lon;
    }

    /** Last write wins: the stored data is replaced, the id, the project and the creation time stay. */
    public void replace(String placeName, String countryCode, double lat, double lon) {
        this.placeName = placeName;
        this.countryCode = countryCode;
        this.lat = lat;
        this.lon = lon;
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
