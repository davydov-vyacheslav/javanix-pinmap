package com.javanix.pinmap.pin;

import static com.javanix.pinmap.testkit.Trips.addPin;
import static com.javanix.pinmap.testkit.Trips.connect;
import static com.javanix.pinmap.testkit.Trips.connection;
import static com.javanix.pinmap.testkit.Trips.createProject;
import static com.javanix.pinmap.testkit.Trips.deleteConnection;
import static com.javanix.pinmap.testkit.Trips.deletePin;
import static com.javanix.pinmap.testkit.Trips.getProject;
import static com.javanix.pinmap.testkit.Trips.pin;
import static com.javanix.pinmap.testkit.Trips.putConnection;
import static com.javanix.pinmap.testkit.Trips.putPin;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.portal.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;

/** Connections between pins (a graph without direction, loops allowed), the delete rule of pins, and clone. */
@IntegrationTest
class ConnectionTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    private Api as(TestUsers.TestUser user) {
        return api.as(user);
    }

    private UUID pinAt(TestUsers.TestUser user, UUID project, String name) {
        return addPin(as(user), project, pin(name, "ES", 41.0, 2.0));
    }

    private int connectionCount(TestUsers.TestUser user, UUID project) {
        return getProject(as(user), project).<List<Object>>json("$.connections").size();
    }

    private int pinCount(TestUsers.TestUser user, UUID project) {
        return getProject(as(user), project).<Integer>json("$.project.pinCount");
    }

    // ---- connecting

    @Test
    void placeFirstConnectLater() {
        var user = users.create();
        var project = createProject(as(user), "Later");
        var bilbao = pinAt(user, project, "Bilbao");
        var gorliz = pinAt(user, project, "Gorliz");
        var id = UUID.randomUUID();

        var created = putConnection(as(user), project, id, connection(bilbao, gorliz, "TRAIN")).expect(201);

        assertThat(created.<String>json("$.id")).isEqualTo(id.toString());
        assertThat(created.<String>json("$.projectId")).isEqualTo(project.toString());
        assertThat(created.<String>json("$.transport")).isEqualTo("TRAIN");
        assertThat(Set.of(created.<String>json("$.pinAId"), created.<String>json("$.pinBId")))
                .containsExactlyInAnyOrder(bilbao.toString(), gorliz.toString());
        var read = getProject(as(user), project).expect(200);
        assertThat(read.<List<String>>json("$.connections[*].id")).containsExactly(id.toString());
        assertThat(read.<Integer>json("$.project.pinCount")).isEqualTo(2);
    }

    @Test
    void aPinHasAnyNumberOfConnections() {
        var user = users.create();
        var project = createProject(as(user), "Many");
        var budapest = pinAt(user, project, "Budapest");
        var bilbao = pinAt(user, project, "Bilbao");
        var barcelona = pinAt(user, project, "Barcelona");
        var arenys = pinAt(user, project, "Arenys");
        var cadaques = pinAt(user, project, "Cadaqués");

        connect(as(user), project, budapest, bilbao, "PLANE");
        connect(as(user), project, budapest, barcelona, "PLANE");
        connect(as(user), project, budapest, arenys, "CAR");
        connect(as(user), project, budapest, cadaques, "BUS");

        assertThat(connectionCount(user, project)).isEqualTo(4);
    }

    @Test
    void anyPinCanBeConnectedToAnyOther() {
        // not only a "root": two pins that already have connections can be joined
        var user = users.create();
        var project = createProject(as(user), "Join");
        var a = pinAt(user, project, "A");
        var b = pinAt(user, project, "B");
        var c = pinAt(user, project, "C");
        var d = pinAt(user, project, "D");
        connect(as(user), project, a, b, "CAR");
        connect(as(user), project, c, d, "CAR");

        connect(as(user), project, b, c, "TRAIN");

        assertThat(connectionCount(user, project)).isEqualTo(3);
    }

    @Test
    void aLoopIsAllowed() {
        var user = users.create();
        var project = createProject(as(user), "Loop");
        var budapest = pinAt(user, project, "Budapest");
        var barcelona = pinAt(user, project, "Barcelona");
        var arenys = pinAt(user, project, "Arenys");
        var cadaques = pinAt(user, project, "Cadaqués");
        connect(as(user), project, budapest, barcelona, "PLANE");
        connect(as(user), project, barcelona, arenys, "CAR");
        connect(as(user), project, arenys, cadaques, "CAR");

        connect(as(user), project, cadaques, budapest, "PLANE");

        assertThat(connectionCount(user, project)).isEqualTo(4);
    }

    @Test
    void twoPinsHaveAtMostOneConnectionWhateverTheOrder() {
        var user = users.create();
        var project = createProject(as(user), "Pair");
        var bilbao = pinAt(user, project, "Bilbao");
        var gorliz = pinAt(user, project, "Gorliz");
        connect(as(user), project, bilbao, gorliz, "TRAIN");

        putConnection(as(user), project, UUID.randomUUID(), connection(gorliz, bilbao, "BUS")).expectProblem(409, "connection_exists");
        putConnection(as(user), project, UUID.randomUUID(), connection(bilbao, gorliz, "BUS")).expectProblem(409, "connection_exists");

        assertThat(connectionCount(user, project)).isEqualTo(1);
    }

    @Test
    void theOrderOfTheUuidsDoesNotMatter() {
        // java.util.UUID compares signed longs, PostgreSQL compares bytes: the canonical order must be the database's
        var user = users.create();
        var project = createProject(as(user), "Uuid order");
        var high = UUID.fromString("80000000-0000-4000-8000-000000000001");
        var low = UUID.fromString("7fffffff-0000-4000-8000-000000000002");
        putPin(as(user), project, high, pin("High", "ES", 41, 2)).expect(201);
        putPin(as(user), project, low, pin("Low", "ES", 42, 3)).expect(201);

        var one = connect(as(user), project, high, low, "CAR");
        putConnection(as(user), project, UUID.randomUUID(), connection(low, high, "CAR")).expectProblem(409, "connection_exists");
        deleteConnection(as(user), project, one).expect(204);
        connect(as(user), project, low, high, "TRAIN");

        assertThat(connectionCount(user, project)).isEqualTo(1);
    }

    @Test
    void changeTheModeOnly() {
        var user = users.create();
        var project = createProject(as(user), "Mode change");
        var bilbao = pinAt(user, project, "Bilbao");
        var gorliz = pinAt(user, project, "Gorliz");
        var id = connect(as(user), project, bilbao, gorliz, "TRAIN");

        var changed = putConnection(as(user), project, id, connection(gorliz, bilbao, "BUS")).expect(200);

        assertThat(changed.<String>json("$.transport")).isEqualTo("BUS");
        var read = getProject(as(user), project);
        assertThat(read.<List<String>>json("$.connections[*].transport")).containsExactly("BUS");
        assertThat(read.<List<String>>json("$.connections[*].id")).containsExactly(id.toString());
    }

    @Test
    void aRetriedWriteCreatesOneConnection() {
        var user = users.create();
        var project = createProject(as(user), "Retry");
        var bilbao = pinAt(user, project, "Bilbao");
        var gorliz = pinAt(user, project, "Gorliz");
        var id = UUID.randomUUID();
        var body = connection(bilbao, gorliz, "TRAIN");

        putConnection(as(user), project, id, body).expect(201);
        putConnection(as(user), project, id, body).expect(200);

        assertThat(connectionCount(user, project)).isEqualTo(1);
    }

    @Test
    void aPinCannotBeConnectedToItself() {
        var user = users.create();
        var project = createProject(as(user), "Self");
        var a = pinAt(user, project, "A");

        putConnection(as(user), project, UUID.randomUUID(), connection(a, a, "CAR")).expectProblem(422, "self_connection");

        assertThat(connectionCount(user, project)).isZero();
    }

    @Test
    void bothPinsMustBelongToTheProject() {
        var user = users.create();
        var one = createProject(as(user), "One");
        var two = createProject(as(user), "Two");
        var inOne = pinAt(user, one, "In one");
        var inTwo = pinAt(user, two, "In two");

        putConnection(as(user), one, UUID.randomUUID(), connection(inOne, inTwo, "CAR")).expectProblem(422, "pin_invalid");
        putConnection(as(user), one, UUID.randomUUID(), connection(inOne, UUID.randomUUID(), "CAR")).expectProblem(422, "pin_invalid");
        putConnection(as(user), one, UUID.randomUUID(), connection(UUID.randomUUID(), UUID.randomUUID(), "CAR")).expectProblem(422, "pin_invalid");

        assertThat(connectionCount(user, one)).isZero();
        assertThat(connectionCount(user, two)).isZero();
    }

    @Test
    void anUnknownTransportModeIsRejected() {
        var user = users.create();
        var project = createProject(as(user), "Mode");
        var a = pinAt(user, project, "A");
        var b = pinAt(user, project, "B");

        putConnection(as(user), project, UUID.randomUUID(), connection(a, b, "BOAT")).expectProblem(400, "validation");
    }

    @Test
    void aConnectionIdIsOwnedByOnePairOfPins() {
        var user = users.create();
        var project = createProject(as(user), "Ids");
        var a = pinAt(user, project, "A");
        var b = pinAt(user, project, "B");
        var c = pinAt(user, project, "C");
        var id = connect(as(user), project, a, b, "CAR");

        putConnection(as(user), project, id, connection(a, c, "CAR")).expectProblem(409, "id_conflict");

        var read = getProject(as(user), project);
        assertThat(read.<List<String>>json("$.connections[*].id")).containsExactly(id.toString());
    }

    @Test
    void aConnectionIdInAnotherProjectOfTheSameUserIsAConflict() {
        var user = users.create();
        var one = createProject(as(user), "One");
        var two = createProject(as(user), "Two");
        var id = connect(as(user), one, pinAt(user, one, "A"), pinAt(user, one, "B"), "CAR");

        putConnection(as(user), two, id, connection(pinAt(user, two, "C"), pinAt(user, two, "D"), "CAR")).expectProblem(409, "id_conflict");

        assertThat(connectionCount(user, two)).isZero();
    }

    @Test
    void aConnectionIdOwnedBySomeoneElseIsNotFound() {
        var f = users.two();
        var theirs = createProject(as(f.a()), "Theirs");
        var mine = createProject(as(f.b()), "Mine");
        var id = connect(as(f.a()), theirs, pinAt(f.a(), theirs, "A"), pinAt(f.a(), theirs, "B"), "CAR");

        putConnection(as(f.b()), mine, id, connection(pinAt(f.b(), mine, "C"), pinAt(f.b(), mine, "D"), "BUS")).expectNotFound();

        assertThat(getProject(as(f.a()), theirs).<List<String>>json("$.connections[*].transport")).containsExactly("CAR");
    }

    // ---- disconnecting

    @Test
    void deletingAConnectionKeepsBothPinsAndTheOtherConnections() {
        var user = users.create();
        var project = createProject(as(user), "Disconnect");
        var barcelona = pinAt(user, project, "Barcelona");
        var arenys = pinAt(user, project, "Arenys");
        var cadaques = pinAt(user, project, "Cadaqués");
        var first = connect(as(user), project, barcelona, arenys, "CAR");
        var second = connect(as(user), project, arenys, cadaques, "CAR");

        deleteConnection(as(user), project, first).expect(204);

        var read = getProject(as(user), project);
        assertThat(read.<Integer>json("$.project.pinCount")).isEqualTo(3);
        assertThat(read.<List<String>>json("$.connections[*].id")).containsExactly(second.toString());
        // deleting what is gone is not an error
        deleteConnection(as(user), project, first).expect(204);
    }

    @Test
    void anotherUserCannotChangeConnections() {
        var f = users.two();
        var project = createProject(as(f.a()), "Theirs");
        var a = pinAt(f.a(), project, "A");
        var b = pinAt(f.a(), project, "B");
        var id = connect(as(f.a()), project, a, b, "CAR");

        putConnection(as(f.b()), project, UUID.randomUUID(), connection(a, b, "BUS")).expectNotFound();
        putConnection(as(f.b()), project, id, connection(a, b, "BUS")).expectNotFound();
        deleteConnection(as(f.b()), project, id).expectNotFound();

        assertThat(getProject(as(f.a()), project).<List<String>>json("$.connections[*].transport")).containsExactly("CAR");
    }

    @Test
    void anonymousRequestsAreRejected() {
        var user = users.create();
        var project = createProject(as(user), "Anon");
        var a = pinAt(user, project, "A");
        var b = pinAt(user, project, "B");
        var id = connect(as(user), project, a, b, "CAR");

        putConnection(api, project, UUID.randomUUID(), connection(a, b, "BUS")).expectProblem(401, "unauthorized");
        deleteConnection(api, project, id).expectProblem(401, "unauthorized");

        assertThat(connectionCount(user, project)).isEqualTo(1);
    }

    // ---- deleting pins

    @Test
    void aPinWithoutConnectionsIsDeletedAlone() {
        var user = users.create();
        var project = createProject(as(user), "Alone");
        var a = pinAt(user, project, "A");
        var b = pinAt(user, project, "B");
        var c = pinAt(user, project, "C");
        connect(as(user), project, a, b, "CAR");

        deletePin(as(user), project, c).expect(204);

        assertThat(pinCount(user, project)).isEqualTo(2);
        assertThat(connectionCount(user, project)).isEqualTo(1);
    }

    @Test
    void aTerminalPinIsDeletedWithItsOneConnection() {
        var user = users.create();
        var project = createProject(as(user), "Terminal");
        var budapest = pinAt(user, project, "Budapest");
        var bilbao = pinAt(user, project, "Bilbao");
        var gorliz = pinAt(user, project, "Gorliz");
        var other = pinAt(user, project, "Other");
        connect(as(user), project, budapest, bilbao, "PLANE");
        var toGorliz = connect(as(user), project, bilbao, gorliz, "TRAIN");
        connect(as(user), project, budapest, other, "CAR");

        deletePin(as(user), project, gorliz).expect(204);

        var read = getProject(as(user), project);
        assertThat(read.<List<String>>json("$.pins[*].id")).doesNotContain(gorliz.toString());
        assertThat(read.<List<String>>json("$.connections[*].id")).doesNotContain(toGorliz.toString()).hasSize(2);
        // Bilbao keeps its other connection
        assertThat(read.<List<String>>json("$.connections[?(@.pinAId=='" + bilbao + "' || @.pinBId=='" + bilbao + "')].id")).hasSize(1);
        // a second delete is not an error: DELETE is idempotent
        deletePin(as(user), project, gorliz).expect(204);
    }

    @Test
    void aConnectingPinCannotBeDeleted() {
        var user = users.create();
        var project = createProject(as(user), "Connecting");
        var budapest = pinAt(user, project, "Budapest");
        var barcelona = pinAt(user, project, "Barcelona");
        var arenys = pinAt(user, project, "Arenys");
        connect(as(user), project, budapest, barcelona, "PLANE");
        connect(as(user), project, barcelona, arenys, "CAR");

        deletePin(as(user), project, barcelona).expectProblem(409, "pin_has_connections");

        var read = getProject(as(user), project);
        assertThat(read.<Integer>json("$.project.pinCount")).isEqualTo(3);
        assertThat(read.<List<Object>>json("$.connections")).hasSize(2);
    }

    @Test
    void aPinInALoopIsConnectingAndMustBeFreedFirst() {
        var user = users.create();
        var project = createProject(as(user), "Loop delete");
        var a = pinAt(user, project, "A");
        var b = pinAt(user, project, "B");
        var c = pinAt(user, project, "C");
        connect(as(user), project, a, b, "CAR");
        connect(as(user), project, b, c, "CAR");
        connect(as(user), project, c, a, "CAR");

        deletePin(as(user), project, a).expectProblem(409, "pin_has_connections");
        assertThat(pinCount(user, project)).isEqualTo(3);
    }

    @Test
    void afterFreeingAConnectingPinItCanBeDeleted() {
        var user = users.create();
        var project = createProject(as(user), "Free it");
        var budapest = pinAt(user, project, "Budapest");
        var barcelona = pinAt(user, project, "Barcelona");
        var arenys = pinAt(user, project, "Arenys");
        var toBarcelona = connect(as(user), project, budapest, barcelona, "PLANE");
        connect(as(user), project, barcelona, arenys, "CAR");

        deleteConnection(as(user), project, toBarcelona).expect(204);
        deletePin(as(user), project, barcelona).expect(204);

        var read = getProject(as(user), project);
        assertThat(read.<List<String>>json("$.pins[*].place.name")).containsExactly("Budapest", "Arenys");
        assertThat(read.<List<Object>>json("$.connections")).isEmpty();
    }

    @Test
    void deletingAProjectTakesItsPinsAndConnections() {
        var user = users.create();
        var project = createProject(as(user), "Gone");
        connect(as(user), project, pinAt(user, project, "A"), pinAt(user, project, "B"), "CAR");

        as(user).delete("/api/v1/projects/" + project).expect(204);

        getProject(as(user), project).expectNotFound();
        assertThat(as(user).get("/api/v1/projects").<List<Object>>json("$")).isEmpty();
    }

    // ---- clone

    @Test
    void cloneIsADeepCopyOfTheGraphLoopIncluded() {
        var user = users.create();
        var project = createProject(as(user), "Original");
        var a = pinAt(user, project, "A");
        var b = pinAt(user, project, "B");
        var c = pinAt(user, project, "C");
        var d = pinAt(user, project, "D");
        connect(as(user), project, a, b, "PLANE");
        connect(as(user), project, b, c, "TRAIN");
        connect(as(user), project, c, a, "CAR");
        connect(as(user), project, c, d, "BUS");
        var cloneId = UUID.randomUUID();

        var clone = as(user).send(HttpMethod.POST, "/api/v1/projects/" + project + "/clone",
                "{\"newProjectId\":\"" + cloneId + "\"}").expect(201);

        assertThat(clone.<String>json("$.id")).isEqualTo(cloneId.toString());
        assertThat(clone.<String>json("$.clonedFromId")).isEqualTo(project.toString());
        assertThat(clone.<Integer>json("$.pinCount")).isEqualTo(4);
        var original = getProject(as(user), project).expect(200);
        var copy = getProject(as(user), cloneId).expect(200);
        // new ids for the pins and the connections
        assertThat(copy.<List<String>>json("$.pins[*].id")).doesNotContainAnyElementsOf(original.<List<String>>json("$.pins[*].id"));
        assertThat(copy.<List<String>>json("$.connections[*].id")).doesNotContainAnyElementsOf(original.<List<String>>json("$.connections[*].id"));
        // the same places in the same order, and the same shape and modes between the copies
        assertThat(copy.<List<String>>json("$.pins[*].place.name")).containsExactly("A", "B", "C", "D");
        assertThat(shape(copy)).isEqualTo(shape(original)).hasSize(4);
        assertThat(shape(copy)).contains("A-B:PLANE", "B-C:TRAIN", "A-C:CAR", "C-D:BUS");
        // the copy belongs to the clone project
        assertThat(copy.<List<String>>json("$.connections[*].projectId")).containsOnly(cloneId.toString());

        // editing the clone leaves the original unchanged
        var oneInCopy = UUID.fromString(copy.<List<String>>json("$.connections[?(@.transport=='CAR')].id").get(0));
        deleteConnection(as(user), cloneId, oneInCopy).expect(204);
        assertThat(connectionCount(user, cloneId)).isEqualTo(3);
        assertThat(shape(getProject(as(user), project))).hasSize(4);
    }

    @Test
    void aRepeatedCloneRequestMakesOneClone() {
        var user = users.create();
        var project = createProject(as(user), "Original");
        connect(as(user), project, pinAt(user, project, "A"), pinAt(user, project, "B"), "CAR");
        var cloneId = UUID.randomUUID();
        var body = "{\"newProjectId\":\"" + cloneId + "\",\"name\":\"Mine\"}";

        as(user).send(HttpMethod.POST, "/api/v1/projects/" + project + "/clone", body).expect(201);
        as(user).send(HttpMethod.POST, "/api/v1/projects/" + project + "/clone", body).expect(201);

        assertThat(pinCount(user, cloneId)).isEqualTo(2);
        assertThat(connectionCount(user, cloneId)).isEqualTo(1);
        assertThat(as(user).get("/api/v1/projects").<List<Object>>json("$")).hasSize(2);
    }

    /** Every connection as "A-B:MODE" with the place names in alphabetical order, so that two projects can be compared. */
    private static Set<String> shape(Api.Res project) {
        List<Map<String, Object>> pins = project.json("$.pins");
        Map<String, String> names = pins.stream().collect(Collectors.toMap(p -> (String) p.get("id"),
                p -> (String) ((Map<?, ?>) p.get("place")).get("name")));
        List<Map<String, Object>> connections = project.json("$.connections");
        var result = new HashSet<String>();
        for (var c : connections) {
            var one = names.get((String) c.get("pinAId"));
            var other = names.get((String) c.get("pinBId"));
            result.add((one.compareTo(other) < 0 ? one + "-" + other : other + "-" + one) + ":" + c.get("transport"));
        }
        return result;
    }
}
