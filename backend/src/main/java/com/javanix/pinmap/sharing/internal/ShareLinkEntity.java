package com.javanix.pinmap.sharing.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "share_links")
public class ShareLinkEntity {

    @Id
    @Column(nullable = false, updatable = false)
    private String token;

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    protected ShareLinkEntity() {
    }

    public ShareLinkEntity(String token, UUID projectId, Instant createdAt) {
        this.token = token;
        this.projectId = projectId;
        this.createdAt = createdAt;
    }

    public String getToken() {
        return token;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void revoke(Instant now) {
        this.revokedAt = now;
    }
}
