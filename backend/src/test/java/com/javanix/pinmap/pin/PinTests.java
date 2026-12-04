package com.javanix.pinmap.pin;

import static com.javanix.pinmap.testkit.Trips.addPin;
import static com.javanix.pinmap.testkit.Trips.createProject;
import static com.javanix.pinmap.testkit.Trips.getProject;
import static com.javanix.pinmap.testkit.Trips.pin;
import static com.javanix.pinmap.testkit.Trips.putPin;
import static com.javanix.pinmap.testkit.Trips.spot;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.pinmap.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** Pins: the place they carry, ids, last write wins, access. Connections and the delete rule are in ConnectionTests. */
@IntegrationTest
class PinTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    private Api as(TestUsers.TestUser user) {
        return api.as(user);
    }

    @Test
    void addAPinStoresItsPlace() {
        var user = users.create();
        var project = createProject(as(user), "Spain");
        var id = UUID.randomUUID();

        var created = putPin(as(user), project, id, pin("Barcelona", "ES", 41.39, 2.17)).expect(201);

        assertThat(created.<String>json("$.place.name")).isEqualTo("Barcelona");
        assertThat(created.<String>json("$.place.countryCode")).isEqualTo("ES");
        assertThat(created.<Double>json("$.place.lat")).isEqualTo(41.39);
        var pins = getProject(as(user), project).expect(200);
        assertThat(pins.<String>json("$.pins[0].place.name")).isEqualTo("Barcelona");
        assertThat(pins.<List<Object>>json("$.connections")).isEmpty();
    }

    @Test
    void aSpotWithoutACityHasALabelAndNoCountry() {
        var user = users.create();
        var project = createProject(as(user), "Sea");
        var id = UUID.randomUUID();

        var created = putPin(as(user), project, id, spot("Camp by the lake", 36.1, -5.3)).expect(201);

        assertThat(created.<String>json("$.place.name")).isEqualTo("Camp by the lake");
        assertThat(created.<Object>json("$.place.countryCode")).isNull();
        var read = getProject(as(user), project).expect(200);
        assertThat(read.<Object>json("$.pins[0].place.countryCode")).isNull();
        // a retried write of the same spot changes nothing
        putPin(as(user), project, id, spot("Camp by the lake", 36.1, -5.3)).expect(200);
        // and the country may be set later: last write wins
        putPin(as(user), project, id, pin("Camp by the lake", "ES", 36.1, -5.3)).expect(200);
        assertThat(getProject(as(user), project).<String>json("$.pins[0].place.countryCode")).isEqualTo("ES");
    }

    @Test
    void aBlankLabelIsRejected() {
        var user = users.create();
        var project = createProject(as(user), "Blank");

        putPin(as(user), project, UUID.randomUUID(), spot("", 36.1, -5.3)).expectProblem(400, "validation");
        putPin(as(user), project, UUID.randomUUID(), spot("   ", 36.1, -5.3)).expectProblem(400, "validation");
        assertThat(getProject(as(user), project).<Integer>json("$.project.pinCount")).isZero();
    }

    @Test
    void aMalformedCountryCodeIsRejected() {
        var user = users.create();
        var project = createProject(as(user), "Country");

        putPin(as(user), project, UUID.randomUUID(), pin("Nowhere", "ZZZ", 41, 2)).expectProblem(400, "validation");
        putPin(as(user), project, UUID.randomUUID(), pin("Nowhere", "es", 41, 2)).expectProblem(400, "validation");
    }

    @Test
    void invalidCoordinatesAreRejected() {
        var user = users.create();
        var project = createProject(as(user), "Bad");

        putPin(as(user), project, UUID.randomUUID(), pin("Nowhere", "ES", 91, 2)).expectProblem(400, "validation");
        putPin(as(user), project, UUID.randomUUID(), pin("Nowhere", "ES", 41, 181)).expectProblem(400, "validation");
    }

    @Test
    void pinsAreListedInTheOrderTheyWereCreated() {
        var user = users.create();
        var project = createProject(as(user), "Order");
        var budapest = addPin(as(user), project, pin("Budapest", "HU", 47.5, 19.04));
        var bilbao = addPin(as(user), project, pin("Bilbao", "ES", 43.26, -2.93));
        var barcelona = addPin(as(user), project, pin("Barcelona", "ES", 41.39, 2.17));

        var ids = getProject(as(user), project).<List<String>>json("$.pins[*].id");

        assertThat(ids).containsExactly(budapest.toString(), bilbao.toString(), barcelona.toString());
    }

    @Test
    void visitingACityTwiceMakesTwoPins() {
        var user = users.create();
        var project = createProject(as(user), "Twice");
        var first = addPin(as(user), project, pin("Budapest", "HU", 47.5, 19.04));
        var second = addPin(as(user), project, pin("Budapest", "HU", 47.5, 19.04));

        assertThat(first).isNotEqualTo(second);
        assertThat(getProject(as(user), project).<Integer>json("$.project.pinCount")).isEqualTo(2);
    }

    @Test
    void aRetriedWriteCreatesOnePin() {
        var user = users.create();
        var project = createProject(as(user), "Retry");
        var id = UUID.randomUUID();
        var body = pin("Budapest", "HU", 47.5, 19.04);

        putPin(as(user), project, id, body).expect(201);
        putPin(as(user), project, id, body).expect(200);

        assertThat(getProject(as(user), project).<Integer>json("$.project.pinCount")).isEqualTo(1);
    }

    @Test
    void theLastWriteWins() {
        var user = users.create();
        var project = createProject(as(user), "LWW");
        var id = addPin(as(user), project, pin("Budapest", "HU", 47.5, 19.04));

        putPin(as(user), project, id, pin("Buda", "HU", 47.5, 19.04)).expect(200);
        putPin(as(user), project, id, pin("Pest", "HU", 47.5, 19.08)).expect(200);

        assertThat(getProject(as(user), project).<String>json("$.pins[0].place.name")).isEqualTo("Pest");
    }

    @Test
    void aPinIdInAnotherProjectOfTheSameUserIsAConflict() {
        var user = users.create();
        var one = createProject(as(user), "One");
        var two = createProject(as(user), "Two");
        var id = addPin(as(user), one, pin("Budapest", "HU", 47.5, 19.04));

        putPin(as(user), two, id, pin("Budapest", "HU", 47.5, 19.04)).expectProblem(409, "id_conflict");
    }

    @Test
    void aPinIdOwnedBySomeoneElseIsNotFound() {
        var f = users.two();
        var theirs = createProject(as(f.a()), "Theirs");
        var mine = createProject(as(f.b()), "Mine");
        var id = addPin(as(f.a()), theirs, pin("Budapest", "HU", 47.5, 19.04));

        putPin(as(f.b()), mine, id, pin("Stolen", "HU", 47.5, 19.04)).expectNotFound();

        assertThat(getProject(as(f.a()), theirs).<String>json("$.pins[0].place.name")).isEqualTo("Budapest");
    }

    @Test
    void anotherUsersProjectCannotBeWritten() {
        var f = users.two();
        var theirs = createProject(as(f.a()), "Theirs");
        var pinId = addPin(as(f.a()), theirs, pin("Budapest", "HU", 47.5, 19.04));

        putPin(as(f.b()), theirs, UUID.randomUUID(), pin("Intruder", "HU", 47, 19)).expectNotFound();
        putPin(as(f.b()), theirs, pinId, pin("Changed", "HU", 47, 19)).expectNotFound();
        as(f.b()).delete("/api/v1/projects/" + theirs + "/pins/" + pinId).expectNotFound();
        getProject(as(f.b()), theirs).expectNotFound();

        var read = getProject(as(f.a()), theirs);
        assertThat(read.<Integer>json("$.project.pinCount")).isEqualTo(1);
        assertThat(read.<String>json("$.pins[0].place.name")).isEqualTo("Budapest");
    }
}
