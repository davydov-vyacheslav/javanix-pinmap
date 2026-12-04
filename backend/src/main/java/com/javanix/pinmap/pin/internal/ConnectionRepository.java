package com.javanix.pinmap.pin.internal;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ConnectionRepository extends JpaRepository<ConnectionEntity, UUID> {

    /** Creation order. */
    List<ConnectionEntity> findByProjectIdOrderByCreatedAtAscIdAsc(UUID projectId);

    List<ConnectionEntity> findByProjectIdInOrderByCreatedAtAscIdAsc(java.util.Collection<UUID> projectIds);

    long countByProjectId(UUID projectId);

    Optional<ConnectionEntity> findByProjectIdAndPinAIdAndPinBId(UUID projectId, UUID pinAId, UUID pinBId);

    @Query("select count(c) from ConnectionEntity c where c.projectId = :projectId and (c.pinAId = :pinId or c.pinBId = :pinId)")
    long countAtPin(@Param("projectId") UUID projectId, @Param("pinId") UUID pinId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ConnectionEntity c where c.id = :id and c.projectId = :projectId")
    int deleteInProject(@Param("id") UUID id, @Param("projectId") UUID projectId);
}
