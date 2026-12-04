package com.javanix.pinmap.pin;

import static com.javanix.pinmap.testkit.Trips.addPin;
import static com.javanix.pinmap.testkit.Trips.connect;
import static com.javanix.pinmap.testkit.Trips.createProject;
import static com.javanix.pinmap.testkit.Trips.deletePin;
import static com.javanix.pinmap.testkit.Trips.pin;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.pinmap.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** DELETE of a pin or a connection of an own project is idempotent, like the delete of a project. */
@IntegrationTest
class IdempotentDeleteTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    @Test
    void deletingTheSamePinTwiceIs204Twice() {
        var user = api.as(users.create());
        var project = createProject(user, "Trip");
        var pin = addPin(user, project, pin("A", "ES", 40, 2));

        deletePin(user, project, pin).expect(204);
        deletePin(user, project, pin).expect(204);
    }

    @Test
    void deletingAPinThatNeverExistedInAnOwnedProjectIs204() {
        var user = api.as(users.create());
        var project = createProject(user, "Trip");

        deletePin(user, project, UUID.randomUUID()).expect(204);
    }

    @Test
    void deletingTheSameConnectionTwiceIs204Twice() {
        var user = api.as(users.create());
        var project = createProject(user, "Trip");
        var a = addPin(user, project, pin("A", "ES", 40, 2));
        var b = addPin(user, project, pin("B", "ES", 41, 2));
        var connection = connect(user, project, a, b, "CAR");

        user.delete("/api/v1/projects/" + project + "/connections/" + connection).expect(204);
        user.delete("/api/v1/projects/" + project + "/connections/" + connection).expect(204);

        assertThat(user.get("/api/v1/projects/" + project).<List<Object>>json("$.connections")).isEmpty();
        assertThat(user.get("/api/v1/projects/" + project).<List<Object>>json("$.pins")).hasSize(2);
    }

    @Test
    void anUnknownOrForeignProjectStays404() {
        var owner = api.as(users.create());
        var other = api.as(users.create());
        var project = createProject(owner, "Mine");
        var pin = addPin(owner, project, pin("A", "ES", 40, 2));

        deletePin(other, project, pin).expectNotFound();
        deletePin(owner, UUID.randomUUID(), pin).expectNotFound();
        assertThat(owner.get("/api/v1/projects/" + project).<List<Object>>json("$.pins")).hasSize(1);
    }
}
