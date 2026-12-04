package com.javanix.pinmap.pin;

import com.javanix.pinmap.api.model.Project;
import com.javanix.pinmap.api.model.ProjectWithPins;
import com.javanix.pinmap.api.model.Role;
import com.javanix.pinmap.common.ApiMapping;
import com.javanix.pinmap.pin.internal.ConnectionService;
import com.javanix.pinmap.project.ProjectView;
import java.util.List;
import org.springframework.stereotype.Component;

/** The one place that turns a project into its API shape, with the pin count, the pins and the connections. */
@Component
public class ProjectViews {

    private final PinService pins;
    private final ConnectionService connections;

    ProjectViews(PinService pins, ConnectionService connections) {
        this.pins = pins;
        this.connections = connections;
    }

    public Project project(ProjectView view, Role role) {
        return toApi(view, role, pins.counts(List.of(view.id())).getOrDefault(view.id(), 0));
    }

    public List<Project> projects(List<ProjectView> views, Role role) {
        var counts = pins.counts(views.stream().map(ProjectView::id).toList());
        return views.stream().map(v -> toApi(v, role, counts.getOrDefault(v.id(), 0))).toList();
    }

    public ProjectWithPins withPins(ProjectView view, Role role) {
        var list = pins.pins(view.id());
        return new ProjectWithPins(toApi(view, role, list.size()), list, connections.list(view.id()));
    }

    /** Several projects with their pins and connections in three queries, not three per project (the account export). */
    public List<ProjectWithPins> withPins(List<ProjectView> views, Role role) {
        var ids = views.stream().map(ProjectView::id).toList();
        var allPins = pins.pinsOf(ids);
        var allConnections = connections.listFor(ids);
        return views.stream().map(view -> {
            var list = allPins.getOrDefault(view.id(), List.of());
            return new ProjectWithPins(toApi(view, role, list.size()), list, allConnections.getOrDefault(view.id(), List.of()));
        }).toList();
    }

    private static Project toApi(ProjectView v, Role role, int pinCount) {
        return new Project(v.id(), v.name(), v.color(), role, v.shared(), pinCount, ApiMapping.utc(v.createdAt()), ApiMapping.utc(v.updatedAt()))
                .description(v.description())
                .clonedFromId(v.clonedFromId());
    }
}
