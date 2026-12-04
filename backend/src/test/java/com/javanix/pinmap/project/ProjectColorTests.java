package com.javanix.pinmap.project;

import static com.javanix.pinmap.testkit.Trips.addPin;
import static com.javanix.pinmap.testkit.Trips.pin;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.portal.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** The colour of a project's thread: a fixed palette, assigned in turn, changeable. */
@IntegrationTest
class ProjectColorTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    private UUID create(TestUsers.TestUser user, String body) {
        var id = UUID.randomUUID();
        api.as(user).put("/api/v1/projects/" + id, body).expect(201);
        return id;
    }

    private String colorOf(TestUsers.TestUser user, UUID id) {
        return api.as(user).get("/api/v1/projects/" + id).<String>json("$.project.color");
    }

    @Test
    void projectsWithoutAColourGetTheNextOnesInTurn() {
        var user = users.create();

        var first = create(user, "{\"name\":\"One\"}");
        var second = create(user, "{\"name\":\"Two\"}");
        var third = create(user, "{\"name\":\"Three\"}");

        assertThat(colorOf(user, first)).isEqualTo("red");
        assertThat(colorOf(user, second)).isEqualTo("orange");
        assertThat(colorOf(user, third)).isEqualTo("amber");
    }

    @Test
    void theLeastUsedColourIsChosenAndTheFirstInPaletteOrderWinsATie() {
        var user = users.create();
        create(user, "{\"name\":\"A\",\"color\":\"red\"}");
        create(user, "{\"name\":\"B\",\"color\":\"orange\"}");

        // red and orange are used once, the rest not at all: amber is the first unused in palette order
        var next = create(user, "{\"name\":\"C\"}");

        assertThat(colorOf(user, next)).isEqualTo("amber");
    }

    @Test
    void theColoursOfOtherUsersDoNotCount() {
        var a = users.create();
        var b = users.create();
        create(a, "{\"name\":\"A\"}");

        assertThat(colorOf(b, create(b, "{\"name\":\"B\"}"))).isEqualTo("red");
    }

    @Test
    void aChosenColourIsKept() {
        var user = users.create();

        var id = create(user, "{\"name\":\"Teal trip\",\"color\":\"teal\"}");

        assertThat(colorOf(user, id)).isEqualTo("teal");
    }

    @Test
    void anUpdateCanChangeTheColourAndWithoutOneKeepsIt() {
        var user = users.create();
        var id = create(user, "{\"name\":\"Trip\",\"color\":\"green\"}");

        var changed = api.as(user).put("/api/v1/projects/" + id, "{\"name\":\"Trip\",\"color\":\"violet\"}").expect(200);
        assertThat(changed.<String>json("$.color")).isEqualTo("violet");

        var renamed = api.as(user).put("/api/v1/projects/" + id, "{\"name\":\"Renamed\"}").expect(200);
        assertThat(renamed.<String>json("$.color")).isEqualTo("violet");
        assertThat(colorOf(user, id)).isEqualTo("violet");
    }

    @Test
    void aRepeatedCreateWithTheSameColourChangesNothing() {
        var user = users.create();
        var id = UUID.randomUUID();
        var first = api.as(user).put("/api/v1/projects/" + id, "{\"name\":\"Trip\",\"color\":\"pink\"}").expect(201);

        var again = api.as(user).put("/api/v1/projects/" + id, "{\"name\":\"Trip\",\"color\":\"pink\"}").expect(200);

        assertThat(again.<String>json("$.updatedAt")).isEqualTo(first.<String>json("$.updatedAt"));
    }

    @Test
    void aColourOutsideThePaletteIsRejected() {
        var user = users.create();

        api.as(user).put("/api/v1/projects/" + UUID.randomUUID(), "{\"name\":\"Trip\",\"color\":\"chartreuse\"}")
                .expectProblem(400, "validation");
        assertThat(api.as(user).get("/api/v1/projects").<List<Object>>json("$")).isEmpty();
    }

    @Test
    void aCloneGetsANewColourAndTheOriginalKeepsItsOwn() {
        var user = users.create();
        var original = create(user, "{\"name\":\"Original\"}");
        addPin(api.as(user), original, pin("Budapest", "HU", 47.5, 19.04));

        var clone = api.as(user).post("/api/v1/projects/" + original + "/clone").expect(201);

        assertThat(colorOf(user, original)).isEqualTo("red");
        // red is used once, so the clone takes the next unused colour
        assertThat(clone.<String>json("$.color")).isEqualTo("orange");
    }

    @Test
    void aSharedProjectCarriesItsColour() {
        var owner = users.create();
        var id = create(owner, "{\"name\":\"Shared\",\"color\":\"blue\"}");
        var token = api.as(owner).put("/api/v1/projects/" + id + "/share", null).expect(200).<String>json("$.token");

        var read = api.get("/api/v1/shared/" + token).expect(200);

        assertThat(read.<String>json("$.project.color")).isEqualTo("blue");
    }

    @Test
    void listCarriesTheColour() {
        var user = users.create();
        create(user, "{\"name\":\"One\",\"color\":\"amber\"}");

        assertThat(api.as(user).get("/api/v1/projects").<List<String>>json("$[*].color")).containsExactly("amber");
    }
}
