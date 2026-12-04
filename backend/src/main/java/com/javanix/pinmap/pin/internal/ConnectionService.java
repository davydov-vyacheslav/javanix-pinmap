package com.javanix.pinmap.pin.internal;

import com.javanix.pinmap.api.model.Connection;
import com.javanix.pinmap.api.model.ConnectionInput;
import com.javanix.pinmap.common.Limits;
import com.javanix.portal.web.NotFoundException;
import com.javanix.portal.web.RuleViolationException;
import com.javanix.portal.web.ProblemCodes;
import com.javanix.pinmap.project.ProjectService;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The connections of a project: undirected threads between two different pins, each with a transport mode. A pin may have
 * any number of connections, two pins have at most one, cycles are allowed. Every write locks the project row first, so two
 * requests cannot together make a second connection between the same two pins.
 */
@Service
public class ConnectionService {

    private final ConnectionRepository connections;
    private final PinRepository pins;
    private final ProjectService projects;
    private final Clock clock;
    private final Limits limits;

    ConnectionService(ConnectionRepository connections, PinRepository pins, ProjectService projects, Clock clock,
            Limits limits) {
        this.connections = connections;
        this.pins = pins;
        this.projects = projects;
        this.clock = clock;
        this.limits = limits;
    }

    public record Upserted(Connection connection, boolean created) {
    }

    /** Creates the connection with the client's id between two pins, or changes its transport mode. */
    @Transactional
    public Upserted upsert(UUID userId, UUID projectId, UUID connectionId, ConnectionInput input) {
        projects.requireOwnedForUpdate(userId, projectId);
        var one = input.getPinAId();
        var other = input.getPinBId();
        if (one.equals(other)) {
            throw new RuleViolationException(HttpStatus.UNPROCESSABLE_ENTITY, "self_connection");
        }
        var transport = input.getTransport().getValue();

        var existing = connections.findById(connectionId).orElse(null);
        if (existing != null && !existing.getProjectId().equals(projectId)) {
            // another project of this user: a conflict; anyone else's project: as if the id did not exist
            if (projects.findOwned(userId, existing.getProjectId()).isPresent()) {
                throw new RuleViolationException(HttpStatus.CONFLICT, "id_conflict");
            }
            throw new NotFoundException();
        }
        if (existing != null) {
            if (!existing.joins(one, other)) {
                throw new RuleViolationException(HttpStatus.CONFLICT, "id_conflict");
            }
            if (!existing.getTransport().equals(transport)) {
                existing.changeTransport(transport);
                connections.saveAndFlush(existing);
                projects.touch(projectId);
            }
            return new Upserted(PinMapping.toApi(existing), false);
        }

        if (!pins.existsByIdAndProjectId(one, projectId) || !pins.existsByIdAndProjectId(other, projectId)) {
            throw new RuleViolationException(HttpStatus.UNPROCESSABLE_ENTITY, "pin_invalid");
        }
        var lower = ConnectionEntity.lower(one, other);
        var higher = ConnectionEntity.higher(one, other);
        if (connections.findByProjectIdAndPinAIdAndPinBId(projectId, lower, higher).isPresent()) {
            throw new RuleViolationException(HttpStatus.CONFLICT, "connection_exists");
        }
        if (connections.countByProjectId(projectId) >= limits.maxConnections()) {
            throw new RuleViolationException(HttpStatus.UNPROCESSABLE_ENTITY, ProblemCodes.LIMIT_REACHED);
        }
        var created = connections.saveAndFlush(
                new ConnectionEntity(connectionId, projectId, one, other, transport, clock.instant()));
        projects.touch(projectId);
        return new Upserted(PinMapping.toApi(created), true);
    }

    /** Deletes the connection; both pins stay. Deleting what is already gone is not an error. */
    @Transactional
    public void delete(UUID userId, UUID projectId, UUID connectionId) {
        projects.requireOwnedForUpdate(userId, projectId);
        if (connections.deleteInProject(connectionId, projectId) > 0) {
            projects.touch(projectId);
        }
    }

    /** The connections of several projects in one query, each list in creation order. */
    @Transactional(readOnly = true)
    public java.util.Map<UUID, List<Connection>> listFor(java.util.Collection<UUID> projectIds) {
        var byProject = new java.util.HashMap<UUID, List<Connection>>();
        if (!projectIds.isEmpty()) {
            for (var connection : connections.findByProjectIdInOrderByCreatedAtAscIdAsc(projectIds)) {
                byProject.computeIfAbsent(connection.getProjectId(), id -> new java.util.ArrayList<>())
                        .add(PinMapping.toApi(connection));
            }
        }
        return byProject;
    }

    /** In creation order. The caller has already checked access to the project (the owner, or a share token). */
    @Transactional(readOnly = true)
    public List<Connection> list(UUID projectId) {
        return connections.findByProjectIdOrderByCreatedAtAscIdAsc(projectId).stream().map(PinMapping::toApi).toList();
    }
}
