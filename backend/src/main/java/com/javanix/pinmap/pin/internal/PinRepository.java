package com.javanix.pinmap.pin.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PinRepository extends JpaRepository<PinEntity, UUID> {

    /** Creation order. */
    List<PinEntity> findByProjectIdOrderByCreatedAtAscIdAsc(UUID projectId);

    List<PinEntity> findByProjectIdInOrderByCreatedAtAscIdAsc(Collection<UUID> projectIds);

    boolean existsByIdAndProjectId(UUID id, UUID projectId);

    long countByProjectId(UUID projectId);

    @Query("select new com.javanix.pinmap.pin.internal.PinCount(p.projectId, count(p)) from PinEntity p "
            + "where p.projectId in :projectIds group by p.projectId")
    List<PinCount> countByProjects(@Param("projectIds") Collection<UUID> projectIds);

    /** The connection of the pin goes with it: the foreign keys of {@code connections} cascade. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from PinEntity p where p.id = :id and p.projectId = :projectId")
    int deleteInProject(@Param("id") UUID id, @Param("projectId") UUID projectId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from PinEntity p where p.projectId = :projectId")
    void deleteAllInProject(@Param("projectId") UUID projectId);
}
