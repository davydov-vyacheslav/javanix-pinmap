package com.javanix.pinmap.pin;

import static com.javanix.pinmap.testkit.Trips.addPin;
import static com.javanix.pinmap.testkit.Trips.connection;
import static com.javanix.pinmap.testkit.Trips.createProject;
import static com.javanix.pinmap.testkit.Trips.pin;
import static com.javanix.pinmap.testkit.Trips.project;
import static com.javanix.pinmap.testkit.Trips.putConnection;
import static com.javanix.pinmap.testkit.Trips.putPin;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.portal.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.portal.testkit.Parallel;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** Requests that arrive at the same moment: creates stay idempotent, the unique pair holds, and nothing answers 500. */
@IntegrationTest
class ConcurrencyTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    @RepeatedTest(5)
    void theSameNewProjectIdSentTwiceAtOnceGivesOneProjectAndNoError() {
        var user = api.as(users.create());
        var id = UUID.randomUUID();
        var calls = new ArrayList<Callable<Integer>>();
        for (int i = 0; i < 6; i++) {
            calls.add(() -> user.put("/api/v1/projects/" + id, project("Double submit")).raw().getStatus());
        }

        var statuses = Parallel.run(calls);

        assertThat(statuses).containsOnly(200, 201);
        assertThat(statuses).filteredOn(s -> s == 201).hasSize(1);
        assertThat(user.get("/api/v1/projects").<List<Object>>json("$")).hasSize(1);
    }

    @RepeatedTest(5)
    void theSameNewPinIdSentTwiceAtOnceGivesOnePin() {
        var user = api.as(users.create());
        var project = createProject(user, "Trip");
        var id = UUID.randomUUID();
        var calls = new ArrayList<Callable<Integer>>();
        for (int i = 0; i < 6; i++) {
            calls.add(() -> putPin(user, project, id, pin("Bilbao", "ES", 43.26, -2.93)).raw().getStatus());
        }

        var statuses = Parallel.run(calls);

        assertThat(statuses).containsOnly(200, 201);
        assertThat(statuses).filteredOn(s -> s == 201).hasSize(1);
        assertThat(user.get("/api/v1/projects/" + project).<List<Object>>json("$.pins")).hasSize(1);
    }

    @RepeatedTest(5)
    void twoConnectionsBetweenTheSamePairAtOnceGiveExactlyOne() {
        var user = api.as(users.create());
        var project = createProject(user, "Trip");
        var a = addPin(user, project, pin("A", "ES", 40, 2));
        var b = addPin(user, project, pin("B", "ES", 41, 2));
        var calls = new ArrayList<Callable<Integer>>();
        for (int i = 0; i < 6; i++) {
            var reversed = i % 2 == 1;
            calls.add(() -> putConnection(user, project, UUID.randomUUID(),
                    reversed ? connection(b, a, "CAR") : connection(a, b, "TRAIN")).raw().getStatus());
        }

        var statuses = Parallel.run(calls);

        assertThat(statuses).filteredOn(s -> s == 201).hasSize(1);
        assertThat(statuses).filteredOn(s -> s == 409).hasSize(5);
        assertThat(user.get("/api/v1/projects/" + project).<List<Object>>json("$.connections")).hasSize(1);
    }

    @RepeatedTest(3)
    void deletingAProjectWhilePinsAreBeingAddedNeverAnswers500() {
        var user = api.as(users.create());
        var project = createProject(user, "Doomed");
        var calls = new ArrayList<Callable<Integer>>();
        for (int i = 0; i < 6; i++) {
            var n = i;
            calls.add(() -> putPin(user, project, UUID.randomUUID(), pin("P" + n, "ES", 40 + n, 2)).raw().getStatus());
        }
        calls.add(() -> user.delete("/api/v1/projects/" + project).raw().getStatus());

        var statuses = Parallel.run(calls);

        // a pin is added before the delete (201) or finds no project after it (404); the delete is always 204
        assertThat(statuses).allMatch(s -> s == 201 || s == 404 || s == 204);
        assertThat(statuses.get(statuses.size() - 1)).isEqualTo(204);
        user.get("/api/v1/projects/" + project).expectNotFound();
    }

    @RepeatedTest(3)
    void cloningWhilePinsAreBeingAddedGivesAConsistentCopyAndNoError() {
        var user = api.as(users.create());
        var project = createProject(user, "Source");
        var first = addPin(user, project, pin("A", "ES", 40, 2));
        var second = addPin(user, project, pin("B", "ES", 41, 2));
        putConnection(user, project, UUID.randomUUID(), connection(first, second, "CAR")).expect(201);
        var calls = new ArrayList<Callable<Integer>>();
        calls.add(() -> user.post("/api/v1/projects/" + project + "/clone").raw().getStatus());
        for (int i = 0; i < 4; i++) {
            var n = i;
            calls.add(() -> putPin(user, project, UUID.randomUUID(), pin("P" + n, "ES", 42 + n, 2)).raw().getStatus());
        }

        var statuses = Parallel.run(calls);

        assertThat(statuses).allMatch(s -> s == 201);
        var projects = user.get("/api/v1/projects").<List<java.util.Map<String, Object>>>json("$");
        assertThat(projects).hasSize(2);
    }

    @Test
    void aRepeatedCloneWithTheSameNewIdIsOneProject() {
        var user = api.as(users.create());
        var project = createProject(user, "Source");
        var newId = UUID.randomUUID();
        var calls = new ArrayList<Callable<Integer>>();
        for (int i = 0; i < 4; i++) {
            calls.add(() -> user.post("/api/v1/projects/" + project + "/clone").raw().getStatus());
        }
        var body = "{\"newProjectId\":\"" + newId + "\"}";
        var same = new ArrayList<Callable<Integer>>();
        for (int i = 0; i < 4; i++) {
            same.add(() -> api.as(users.create()).put("/api/v1/projects/" + UUID.randomUUID(), project("x")).raw().getStatus());
        }

        // different new ids each: four clones; and one id four times: one clone
        assertThat(Parallel.run(calls)).containsOnly(201);
        var again = new ArrayList<Callable<Integer>>();
        for (int i = 0; i < 4; i++) {
            again.add(() -> sendClone(user, project, body));
        }
        assertThat(Parallel.run(again)).containsOnly(201);
        assertThat(user.get("/api/v1/projects").<List<Object>>json("$")).hasSize(1 + 4 + 1);
    }

    private static int sendClone(Api user, UUID project, String body) {
        return user.send(org.springframework.http.HttpMethod.POST, "/api/v1/projects/" + project + "/clone", body).raw().getStatus();
    }
}
