package com.javanix.pinmap.testkit;

import com.javanix.portal.testkit.Api;
import com.javanix.portal.testkit.Api.Res;
import java.util.UUID;

/** JSON bodies and calls for the trip tests (projects, pins, connections, share links). */
public final class Trips {

    private Trips() {
    }

    public static String project(String name) {
        return "{\"name\":\"" + name + "\"}";
    }

    /** A pin with a city: the name and the country of the place. */
    public static String pin(String name, String country, double lat, double lon) {
        return "{\"place\":{\"name\":\"" + name + "\",\"countryCode\":\"" + country + "\",\"lat\":" + lat + ",\"lon\":" + lon + "}}";
    }

    /** A spot without a city: a label typed by the user and no country. */
    public static String spot(String label, double lat, double lon) {
        return "{\"place\":{\"name\":\"" + label + "\",\"lat\":" + lat + ",\"lon\":" + lon + "}}";
    }

    public static String connection(UUID one, UUID other, String transport) {
        return "{\"pinAId\":\"" + one + "\",\"pinBId\":\"" + other + "\",\"transport\":\"" + transport + "\"}";
    }

    public static UUID createProject(Api api, String name) {
        var id = UUID.randomUUID();
        api.put("/api/v1/projects/" + id, project(name)).expect(201);
        return id;
    }

    public static Res putPin(Api api, UUID projectId, UUID pinId, String body) {
        return api.put("/api/v1/projects/" + projectId + "/pins/" + pinId, body);
    }

    public static UUID addPin(Api api, UUID projectId, String body) {
        var id = UUID.randomUUID();
        putPin(api, projectId, id, body).expect(201);
        return id;
    }

    public static Res putConnection(Api api, UUID projectId, UUID connectionId, String body) {
        return api.put("/api/v1/projects/" + projectId + "/connections/" + connectionId, body);
    }

    /** Connects two pins and expects the connection to be created; returns the connection id. */
    public static UUID connect(Api api, UUID projectId, UUID one, UUID other, String transport) {
        var id = UUID.randomUUID();
        putConnection(api, projectId, id, connection(one, other, transport)).expect(201);
        return id;
    }

    public static Res deletePin(Api api, UUID projectId, UUID pinId) {
        return api.delete("/api/v1/projects/" + projectId + "/pins/" + pinId);
    }

    public static Res deleteConnection(Api api, UUID projectId, UUID connectionId) {
        return api.delete("/api/v1/projects/" + projectId + "/connections/" + connectionId);
    }

    public static Res getProject(Api api, UUID projectId) {
        return api.get("/api/v1/projects/" + projectId);
    }
}
