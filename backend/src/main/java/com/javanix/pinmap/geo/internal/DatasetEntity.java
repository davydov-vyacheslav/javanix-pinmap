package com.javanix.pinmap.geo.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.Immutable;

/** Version of a loaded dataset, written by the ops Job in the same transaction as the data. */
@Entity
@Immutable
@Table(name = "datasets")
public class DatasetEntity {

    @Id
    private String name;

    @Column(nullable = false)
    private String version;

    @Column(name = "loaded_at", nullable = false, insertable = false, updatable = false)
    private Instant loadedAt;

    protected DatasetEntity() {
    }

    public DatasetEntity(String name, String version) {
        this.name = name;
        this.version = version;
    }

    public String getName() {
        return name;
    }

    public String getVersion() {
        return version;
    }
}
