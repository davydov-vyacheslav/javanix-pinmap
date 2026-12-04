package com.javanix.pinmap.project;

import static com.javanix.pinmap.testkit.Trips.addPin;
import static com.javanix.pinmap.testkit.Trips.pin;
import static com.javanix.pinmap.testkit.Trips.createProject;
import static com.javanix.pinmap.testkit.Trips.getProject;
import static com.javanix.pinmap.testkit.Trips.project;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.portal.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class ProjectTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    @Test
    void createProjectStartsEmptyAndIsOwnedByTheCaller() {
        var user = users.create();
        var id = UUID.randomUUID();

        var created = api.as(user).put("/api/v1/projects/" + id, "{\"name\":\"Spain 2025\",\"description\":\"tapas\"}").expect(201);

        assertThat(created.<String>json("$.id")).isEqualTo(id.toString());
        assertThat(created.<String>json("$.name")).isEqualTo("Spain 2025");
        assertThat(created.<String>json("$.role")).isEqualTo("OWNER");
        assertThat(created.<Integer>json("$.pinCount")).isZero();
        var read = getProject(api.as(user), id).expect(200);
        assertThat(read.<List<Object>>json("$.pins")).isEmpty();
    }

    @Test
    void aRepeatedCreateIsIdempotent() {
        var user = users.create();
        var id = UUID.randomUUID();
        var first = api.as(user).put("/api/v1/projects/" + id, project("Trip")).expect(201);

        var again = api.as(user).put("/api/v1/projects/" + id, project("Trip")).expect(200);

        assertThat(again.<String>json("$.updatedAt")).isEqualTo(first.<String>json("$.updatedAt"));
        assertThat(api.as(user).get("/api/v1/projects").<List<Object>>json("$")).hasSize(1);
    }

    @Test
    void theLastWriteWins() {
        var user = users.create();
        var id = createProject(api.as(user), "Old");

        var updated = api.as(user).put("/api/v1/projects/" + id, "{\"name\":\"New\",\"description\":\"d\"}").expect(200);

        assertThat(updated.<String>json("$.name")).isEqualTo("New");
        assertThat(getProject(api.as(user), id).<String>json("$.project.description")).isEqualTo("d");
    }

    @Test
    void aBlankNameIsRejected() {
        var user = users.create();

        api.as(user).put("/api/v1/projects/" + UUID.randomUUID(), project("   ")).expectProblem(400, "validation");
    }

    @Test
    void listIsScopedAndMostRecentlyUpdatedFirst() {
        var user = users.create();
        var first = createProject(api.as(user), "First");
        var second = createProject(api.as(user), "Second");
        addPin(api.as(user), first, pin("Budapest", "HU", 47.5, 19.04));

        var list = api.as(user).get("/api/v1/projects").expect(200);

        assertThat(list.<List<String>>json("$[*].id")).containsExactly(first.toString(), second.toString());
        assertThat(list.<Integer>json("$[0].pinCount")).isEqualTo(1);
    }

    @Test
    void anotherUsersProjectIsNotFoundAndNothingChanges() {
        var f = users.two();
        var id = createProject(api.as(f.a()), "Mine");

        getProject(api.as(f.b()), id).expectNotFound();
        api.as(f.b()).put("/api/v1/projects/" + id, project("Stolen")).expectNotFound();
        api.as(f.b()).delete("/api/v1/projects/" + id).expect(204);
        api.as(f.b()).post("/api/v1/projects/" + id + "/clone").expectNotFound();

        assertThat(getProject(api.as(f.a()), id).<String>json("$.project.name")).isEqualTo("Mine");
        assertThat(api.as(f.b()).get("/api/v1/projects").<List<Object>>json("$")).isEmpty();
    }

    @Test
    void anonymousCallsAreUnauthorized() {
        api.get("/api/v1/projects").expectProblem(401, "unauthorized");
    }

    @Test
    void deletingAProjectRemovesItsPinsAndShareLink() {
        var user = users.create();
        var id = createProject(api.as(user), "Gone");
        addPin(api.as(user), id, pin("Budapest", "HU", 47.5, 19.04));
        var token = api.as(user).put("/api/v1/projects/" + id + "/share", null).expect(200).<String>json("$.token");

        api.as(user).delete("/api/v1/projects/" + id).expect(204);

        getProject(api.as(user), id).expectNotFound();
        api.get("/api/v1/shared/" + token).expectNotFound();
    }
}
