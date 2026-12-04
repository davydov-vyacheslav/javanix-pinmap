package com.javanix.pinmap.sharing;

import static com.javanix.pinmap.testkit.Trips.createProject;
import static com.javanix.pinmap.testkit.Trips.getProject;
import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.portal.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;

/** The `shared` flag of a project: true exactly while it has an active share link, in every shape a project is returned in. */
@IntegrationTest
class SharedStateTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    private void share(TestUsers.TestUser owner, UUID project) {
        api.as(owner).put("/api/v1/projects/" + project + "/share", null).expect(200);
    }

    private void unshare(TestUsers.TestUser owner, UUID project) {
        api.as(owner).delete("/api/v1/projects/" + project + "/share").expect(204);
    }

    /** The flag of a project as the list shows it. */
    private boolean inList(TestUsers.TestUser user, UUID project) {
        var found = api.as(user).get("/api/v1/projects").expect(200).<List<Boolean>>json("$[?(@.id=='" + project + "')].shared");
        assertThat(found).hasSize(1);
        return found.get(0);
    }

    private boolean inRead(TestUsers.TestUser user, UUID project) {
        return getProject(api.as(user), project).<Boolean>json("$.project.shared");
    }

    @Test
    void aNewProjectIsNotShared() {
        var owner = users.create();
        var project = createProject(api.as(owner), "Private");

        assertThat(inList(owner, project)).isFalse();
        assertThat(inRead(owner, project)).isFalse();
    }

    @Test
    void theListMarksOnlyTheSharedProject() {
        var owner = users.create();
        var open = createProject(api.as(owner), "Open");
        var closed = createProject(api.as(owner), "Closed");

        share(owner, open);

        assertThat(inList(owner, open)).isTrue();
        assertThat(inList(owner, closed)).isFalse();
        assertThat(inRead(owner, open)).isTrue();
        assertThat(inRead(owner, closed)).isFalse();
    }

    @Test
    void revokingTheLinkClearsTheFlagAndSharingAgainSetsItAgain() {
        var owner = users.create();
        var project = createProject(api.as(owner), "Trip");

        share(owner, project);
        unshare(owner, project);

        assertThat(inList(owner, project)).isFalse();
        assertThat(inRead(owner, project)).isFalse();

        share(owner, project);

        assertThat(inList(owner, project)).isTrue();
    }

    @Test
    void creatingTheLinkTwiceKeepsOneLinkAndTheFlag() {
        var owner = users.create();
        var project = createProject(api.as(owner), "Trip");

        share(owner, project);
        share(owner, project);

        assertThat(inRead(owner, project)).isTrue();
    }

    @Test
    void revokingWhenThereIsNoLinkKeepsTheFlagFalse() {
        var owner = users.create();
        var project = createProject(api.as(owner), "Trip");

        unshare(owner, project);

        assertThat(inRead(owner, project)).isFalse();
    }

    @Test
    void renamingOrRecolouringASharedProjectKeepsTheFlag() {
        var owner = users.create();
        var project = createProject(api.as(owner), "Trip");
        share(owner, project);

        api.as(owner).put("/api/v1/projects/" + project, "{\"name\":\"Renamed\",\"color\":\"teal\"}").expect(200);

        assertThat(inRead(owner, project)).isTrue();
        assertThat(inList(owner, project)).isTrue();
    }

    @Test
    void theResponseOfAnUpdateCarriesTheFlag() {
        var owner = users.create();
        var project = createProject(api.as(owner), "Trip");
        share(owner, project);

        var res = api.as(owner).put("/api/v1/projects/" + project, "{\"name\":\"Trip 2\"}").expect(200);

        assertThat(res.<Boolean>json("$.shared")).isTrue();
    }

    @Test
    void sharingDoesNotChangeTheOrderOfTheList() {
        var owner = users.create();
        var older = createProject(api.as(owner), "Older");
        var newer = createProject(api.as(owner), "Newer");

        share(owner, older);

        // the list is most recently updated first, and creating a link is not an edit
        assertThat(api.as(owner).get("/api/v1/projects").expect(200).<List<String>>json("$[*].id"))
                .containsExactly(newer.toString(), older.toString());
    }

    @Test
    void anotherUserSeesNothingOfIt() {
        var f = users.two();
        var mine = createProject(api.as(f.a()), "Mine");
        var theirs = createProject(api.as(f.b()), "Theirs");

        share(f.a(), mine);

        assertThat(inList(f.a(), mine)).isTrue();
        assertThat(inList(f.b(), theirs)).isFalse();
        assertThat(api.as(f.b()).get("/api/v1/projects").expect(200).<List<String>>json("$[*].id")).containsExactly(theirs.toString());
        api.as(f.b()).get("/api/v1/projects/" + mine).expectNotFound();
    }

    @Test
    void anotherUserCannotSwitchTheFlag() {
        var f = users.two();
        var project = createProject(api.as(f.a()), "Mine");

        api.as(f.b()).put("/api/v1/projects/" + project + "/share", null).expectNotFound();
        api.as(f.b()).delete("/api/v1/projects/" + project + "/share").expect(204);

        assertThat(inRead(f.a(), project)).isFalse();
        share(f.a(), project);
        api.as(f.b()).delete("/api/v1/projects/" + project + "/share").expect(204);
        assertThat(inRead(f.a(), project)).isTrue();
    }

    @Test
    void theAnonymousReadOfASharedProjectIsMarkedShared() {
        var owner = users.create();
        var project = createProject(api.as(owner), "Trip");
        var token = api.as(owner).put("/api/v1/projects/" + project + "/share", null).expect(200).<String>json("$.token");

        var res = api.get("/api/v1/shared/" + token).expect(200);

        assertThat(res.<Boolean>json("$.project.shared")).isTrue();
        assertThat(res.<String>json("$.project.role")).isEqualTo("VIEWER");
    }

    @Test
    void aCloneStartsUnsharedAndTheOriginalKeepsItsFlag() {
        var owner = users.create();
        var project = createProject(api.as(owner), "Trip");
        share(owner, project);

        var clone = api.as(owner).post("/api/v1/projects/" + project + "/clone").expect(201);

        assertThat(clone.<Boolean>json("$.shared")).isFalse();
        assertThat(inRead(owner, project)).isTrue();
        assertThat(inList(owner, UUID.fromString(clone.json("$.id")))).isFalse();
    }

    @Test
    void aCloneMadeThroughAShareLinkStartsUnsharedForItsNewOwner() {
        var f = users.two();
        var project = createProject(api.as(f.a()), "Trip");
        var token = api.as(f.a()).put("/api/v1/projects/" + project + "/share", null).expect(200).<String>json("$.token");

        var clone = api.as(f.b()).send(HttpMethod.POST, "/api/v1/shared/" + token + "/clone", null).expect(201);

        assertThat(clone.<Boolean>json("$.shared")).isFalse();
        assertThat(inRead(f.a(), project)).isTrue();
    }

    @Test
    void theExportCarriesTheFlagAndAgreesWithTheShareState() {
        var owner = users.create();
        var open = createProject(api.as(owner), "Open");
        var closed = createProject(api.as(owner), "Closed");
        share(owner, open);

        var export = api.as(owner).get("/api/v1/me/export").expect(200);

        assertThat(export.<List<Boolean>>json("$.projects[?(@.project.id=='" + open + "')].project.shared")).containsExactly(true);
        assertThat(export.<List<Boolean>>json("$.projects[?(@.project.id=='" + open + "')].shared")).containsExactly(true);
        assertThat(export.<List<Boolean>>json("$.projects[?(@.project.id=='" + closed + "')].project.shared")).containsExactly(false);
        assertThat(export.<List<Boolean>>json("$.projects[?(@.project.id=='" + closed + "')].shared")).containsExactly(false);
    }

    @Test
    void deletingASharedProjectLeavesNoFlagBehindForTheNextProject() {
        var owner = users.create();
        var gone = createProject(api.as(owner), "Gone");
        share(owner, gone);
        api.as(owner).delete("/api/v1/projects/" + gone).expect(204);

        var next = createProject(api.as(owner), "Next");

        assertThat(inList(owner, next)).isFalse();
    }
}
