package com.javanix.pinmap.sharing;

import static com.javanix.pinmap.testkit.Trips.addPin;
import static com.javanix.pinmap.testkit.Trips.connect;
import static com.javanix.pinmap.testkit.Trips.createProject;
import static com.javanix.pinmap.testkit.Trips.getProject;
import static com.javanix.pinmap.testkit.Trips.pin;
import static com.javanix.pinmap.testkit.Trips.putPin;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.pinmap.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;

@IntegrationTest
class SharingTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    private String share(TestUsers.TestUser owner, UUID project) {
        return api.as(owner).put("/api/v1/projects/" + project + "/share", null).expect(200).json("$.token");
    }

    private UUID tripWithTwoPins(TestUsers.TestUser owner) {
        var project = createProject(api.as(owner), "Shared trip");
        var budapest = addPin(api.as(owner), project, pin("Budapest", "HU", 47.5, 19.04));
        var bilbao = addPin(api.as(owner), project, pin("Bilbao", "ES", 43.26, -2.93));
        connect(api.as(owner), project, budapest, bilbao, "PLANE");
        return project;
    }

    @Test
    void anAnonymousVisitorReadsTheProjectAsViewerWithoutASession() {
        var owner = users.create();
        var token = share(owner, tripWithTwoPins(owner));

        var res = api.get("/api/v1/shared/" + token).expect(200);

        assertThat(res.<String>json("$.project.role")).isEqualTo("VIEWER");
        assertThat(res.<List<Object>>json("$.pins")).hasSize(2);
        assertThat(res.<List<String>>json("$.connections[*].transport")).containsExactly("PLANE");
        assertThat(res.raw().getHeaders("Set-Cookie")).noneMatch(h -> h.startsWith("SESSION"));
    }

    @Test
    void theTokenIsLongAndRandom() {
        var owner = users.create();
        var a = share(owner, tripWithTwoPins(owner));
        var b = share(owner, tripWithTwoPins(owner));

        assertThat(a).hasSizeGreaterThanOrEqualTo(22).matches("[A-Za-z0-9_-]+").isNotEqualTo(b);
        assertThat(a.length() * 6).isGreaterThanOrEqualTo(128);
    }

    @Test
    void thereIsOneActiveLinkPerProject() {
        var owner = users.create();
        var project = tripWithTwoPins(owner);

        var first = share(owner, project);
        var second = share(owner, project);

        assertThat(second).isEqualTo(first);
        var read = api.as(owner).get("/api/v1/projects/" + project + "/share").expect(200);
        assertThat(read.<String>json("$.token")).isEqualTo(first);
        assertThat(read.<String>json("$.url")).endsWith("/shared/" + first);
    }

    @Test
    void aRevokedLinkIsNotFoundAndANewLinkDiffers() {
        var owner = users.create();
        var project = tripWithTwoPins(owner);
        var old = share(owner, project);

        api.as(owner).delete("/api/v1/projects/" + project + "/share").expect(204);

        api.get("/api/v1/shared/" + old).expectNotFound();
        api.as(owner).get("/api/v1/projects/" + project + "/share").expectNotFound();
        var fresh = share(owner, project);
        assertThat(fresh).isNotEqualTo(old);
        api.get("/api/v1/shared/" + fresh).expect(200);
        api.get("/api/v1/shared/" + old).expectNotFound();
    }

    @Test
    void anUnknownTokenIsNotFound() {
        api.get("/api/v1/shared/" + "A".repeat(43)).expectNotFound();
    }

    @Test
    void aVisitorCannotWriteWithAShareToken() {
        var owner = users.create();
        var project = tripWithTwoPins(owner);
        var token = share(owner, project);

        // nothing accepts a share token as the authority for a write: anonymous writes are refused, the shared path is read-only
        putPin(api, project, UUID.randomUUID(), pin("Intruder", "HU", 47, 19)).expectProblem(401, "unauthorized");
        api.send(HttpMethod.PUT, "/api/v1/shared/" + token, "{\"name\":\"x\"}").expect(401);
        api.send(HttpMethod.DELETE, "/api/v1/shared/" + token, null).expect(401);
        assertThat(getProject(api.as(owner), project).<Integer>json("$.project.pinCount")).isEqualTo(2);
    }

    @Test
    void aSignedInStrangerHoldingTheTokenStillCannotWrite() {
        var f = users.two();
        var project = tripWithTwoPins(f.a());
        share(f.a(), project);

        putPin(api.as(f.b()), project, UUID.randomUUID(), pin("Intruder", "HU", 47, 19)).expectNotFound();
        api.as(f.b()).get("/api/v1/projects/" + project).expectNotFound();
    }

    @Test
    void aSignedInViewerClonesASharedProject() {
        var f = users.two();
        var token = share(f.a(), tripWithTwoPins(f.a()));
        var cloneId = UUID.randomUUID();

        var clone = api.as(f.b()).send(HttpMethod.POST, "/api/v1/shared/" + token + "/clone",
                "{\"newProjectId\":\"" + cloneId + "\"}").expect(201);

        assertThat(clone.<String>json("$.role")).isEqualTo("OWNER");
        assertThat(clone.<Integer>json("$.pinCount")).isEqualTo(2);
        assertThat(api.as(f.b()).get("/api/v1/projects/" + cloneId).expect(200).<String>json("$.project.name")).isEqualTo("Copy of Shared trip");
        assertThat(api.as(f.a()).get("/api/v1/projects").<List<Object>>json("$")).hasSize(1);
    }

    @Test
    void anAnonymousVisitorCannotCloneAndARevokedTokenCannotBeCloned() {
        var f = users.two();
        var project = tripWithTwoPins(f.a());
        var token = share(f.a(), project);

        api.send(HttpMethod.POST, "/api/v1/shared/" + token + "/clone", null).expectProblem(401, "unauthorized");
        api.as(f.a()).delete("/api/v1/projects/" + project + "/share").expect(204);
        api.as(f.b()).send(HttpMethod.POST, "/api/v1/shared/" + token + "/clone", null).expectNotFound();
    }

    @Test
    void shareLinksAreScopedToTheOwner() {
        var f = users.two();
        var project = tripWithTwoPins(f.a());
        var token = share(f.a(), project);

        api.as(f.b()).put("/api/v1/projects/" + project + "/share", null).expectNotFound();
        api.as(f.b()).get("/api/v1/projects/" + project + "/share").expectNotFound();
        api.as(f.b()).delete("/api/v1/projects/" + project + "/share").expect(204);

        api.get("/api/v1/shared/" + token).expect(200);
    }
}
