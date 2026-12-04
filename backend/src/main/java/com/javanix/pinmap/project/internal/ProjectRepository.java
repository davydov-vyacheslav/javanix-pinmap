package com.javanix.pinmap.project.internal;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectRepository extends JpaRepository<ProjectEntity, UUID> {

    List<ProjectEntity> findByUserIdOrderByUpdatedAtDesc(UUID userId);

    Optional<ProjectEntity> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    /**
     * A shared lock on the project row ({@code for share}): used by a clone, which reads the pins and the connections of its
     * source in two queries and must not see a write of the owner in between. Writers take the exclusive lock.
     */
    @Lock(LockModeType.PESSIMISTIC_READ)
    @Query("select p from ProjectEntity p where p.id = :id")
    Optional<ProjectEntity> lockSharedById(@Param("id") UUID id);

    /** Serialises the writes of one project (pins, share link), so that two requests cannot make a cycle together. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from ProjectEntity p where p.id = :id and p.userId = :userId")
    Optional<ProjectEntity> lockByIdAndUserId(@Param("id") UUID id, @Param("userId") UUID userId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update ProjectEntity p set p.updatedAt = :now where p.id = :id")
    void touch(@Param("id") UUID id, @Param("now") Instant now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ProjectEntity p where p.id = :id and p.userId = :userId")
    void deleteOwned(@Param("id") UUID id, @Param("userId") UUID userId);
}
