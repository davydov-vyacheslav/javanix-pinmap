package com.javanix.pinmap.sharing.internal;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ShareLinkRepository extends JpaRepository<ShareLinkEntity, String> {

    Optional<ShareLinkEntity> findByProjectIdAndRevokedAtIsNull(UUID projectId);

    List<ShareLinkEntity> findByProjectIdInAndRevokedAtIsNull(java.util.Collection<UUID> projectIds);

    Optional<ShareLinkEntity> findByTokenAndRevokedAtIsNull(String token);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ShareLinkEntity s where s.projectId = :projectId")
    void deleteAllInProject(@Param("projectId") UUID projectId);
}
