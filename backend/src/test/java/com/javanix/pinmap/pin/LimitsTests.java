package com.javanix.pinmap.pin;

import static com.javanix.pinmap.testkit.Trips.addPin;
import static com.javanix.pinmap.testkit.Trips.connect;
import static com.javanix.pinmap.testkit.Trips.createProject;
import static com.javanix.pinmap.testkit.Trips.deletePin;
import static com.javanix.pinmap.testkit.Trips.pin;
import static com.javanix.pinmap.testkit.Trips.project;
import static com.javanix.pinmap.testkit.Trips.putConnection;
import static com.javanix.pinmap.testkit.Trips.putPin;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.pinmap.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.Parallel;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.ArrayList;
import java.util.UUID;
import java.util.concurrent.Callable;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;

/** The limits, with small ones so that the tests stay fast (a context of its own): 3 projects, 4 pins, 2 connections, 2000 bytes. */
@IntegrationTest
@TestPropertySource(properties = {"pinmap.limits.max-projects=3", "pinmap.limits.max-pins=4",
        "pinmap.limits.max-connections=2", "pinmap.limits.max-body-bytes=2000"})
class LimitsTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    @Test
    void aUserCannotCreateMoreProjectsThanTheLimit() {
        var user = api.as(users.create());
        createProject(user, "1");
        createProject(user, "2");
        var third = createProject(user, "3");

        user.put("/api/v1/projects/" + UUID.randomUUID(), project("4")).expectProblem(422, "limit_reached");
        // repeating a create that succeeded is not another project
        user.put("/api/v1/projects/" + third, project("3")).expect(200);
        assertThat(user.get("/api/v1/projects").<java.util.List<Object>>json("$")).hasSize(3);
    }

    @Test
    void theLimitIsPerUser() {
        var one = api.as(users.create());
        var other = api.as(users.create());
        for (int i = 0; i < 3; i++) {
            createProject(one, "p" + i);
        }

        one.put("/api/v1/projects/" + UUID.randomUUID(), project("x")).expectProblem(422, "limit_reached");
        other.put("/api/v1/projects/" + UUID.randomUUID(), project("x")).expect(201);
    }

    @Test
    void aCloneCountsAsAProject() {
        var user = api.as(users.create());
        var source = createProject(user, "1");
        var second = createProject(user, "2");
        createProject(user, "3");

        user.post("/api/v1/projects/" + source + "/clone").expectProblem(422, "limit_reached");
        user.delete("/api/v1/projects/" + source).expect(204);
        user.post("/api/v1/projects/" + second + "/clone").expect(201);
        user.post("/api/v1/projects/" + second + "/clone").expectProblem(422, "limit_reached");
    }

    @Test
    void aProjectCannotHoldMoreThanTheLimitOfPins() {
        var user = api.as(users.create());
        var project = createProject(user, "Trip");
        UUID last = null;
        for (int i = 0; i < 4; i++) {
            last = addPin(user, project, pin("P" + i, "ES", 40 + i, 2));
        }

        putPin(user, project, UUID.randomUUID(), pin("Fifth", "ES", 45, 2)).expectProblem(422, "limit_reached");
        // the same request again is a repeat, not a fifth pin
        putPin(user, project, last, pin("P3", "ES", 43, 2)).expect(200);
        // a deleted pin frees its place
        deletePin(user, project, last).expect(204);
        putPin(user, project, UUID.randomUUID(), pin("Fifth", "ES", 45, 2)).expect(201);
    }

    @Test
    void pinsCreatedAtTheSameMomentNeverPassTheLimit() {
        var user = api.as(users.create());
        var project = createProject(user, "Race");
        var calls = new ArrayList<Callable<Integer>>();
        for (int i = 0; i < 8; i++) {
            var n = i;
            calls.add(() -> putPin(user, project, UUID.randomUUID(), pin("P" + n, "ES", 40 + n, 2)).raw().getStatus());
        }

        var statuses = Parallel.run(calls);

        assertThat(statuses).filteredOn(s -> s == 201).hasSize(4);
        assertThat(statuses).filteredOn(s -> s == 422).hasSize(4);
        assertThat(user.get("/api/v1/projects/" + project).<java.util.List<Object>>json("$.pins")).hasSize(4);
    }

    @Test
    void aProjectCannotHoldMoreThanTheLimitOfConnections() {
        var user = api.as(users.create());
        var project = createProject(user, "Trip");
        var a = addPin(user, project, pin("A", "ES", 40, 2));
        var b = addPin(user, project, pin("B", "ES", 41, 2));
        var c = addPin(user, project, pin("C", "ES", 42, 2));
        var d = addPin(user, project, pin("D", "ES", 43, 2));
        connect(user, project, a, b, "CAR");
        var second = connect(user, project, b, c, "CAR");

        putConnection(user, project, UUID.randomUUID(), com.javanix.pinmap.testkit.Trips.connection(c, d, "CAR"))
                .expectProblem(422, "limit_reached");
        putConnection(user, project, second, com.javanix.pinmap.testkit.Trips.connection(b, c, "CAR")).expect(200);
    }

    @Test
    void aBodyAboveTheLimitIsRejectedWith413AndChangesNothing() {
        var user = api.as(users.create());
        var id = UUID.randomUUID();
        var big = "{\"name\":\"Big\",\"description\":\"" + "x".repeat(2100) + "\"}";

        user.put("/api/v1/projects/" + id, big).expectProblem(413, "payload_too_large");

        user.get("/api/v1/projects/" + id).expectNotFound();
    }

    @Test
    void aBodyAboveTheLimitIsRejectedBeforeSignInToo() {
        // the limit runs ahead of the security chain: an anonymous caller cannot make the server read a large body
        api.put("/api/v1/projects/" + UUID.randomUUID(), "{\"name\":\"" + "x".repeat(2100) + "\"}")
                .expectProblem(413, "payload_too_large");
    }
}
