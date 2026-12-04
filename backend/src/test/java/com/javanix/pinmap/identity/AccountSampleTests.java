package com.javanix.pinmap.identity;

import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.pinmap.identity.internal.AccountService;
import com.javanix.pinmap.identity.internal.ExternalProfile;
import com.javanix.pinmap.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;

/** Signing in again after deleting the account: a new user who gets the sample project (the sample is on only here). */
@IntegrationTest
@TestPropertySource(properties = "pinmap.sample-data.enabled=true")
class AccountSampleTests {

    @Autowired Api api;
    @Autowired TestUsers users;
    @Autowired AccountService accounts;

    @Test
    void theSamePersonSigningInAgainIsANewUserWithTheSampleProject() {
        var old = users.create();
        assertThat(api.as(old).get("/api/v1/projects").<List<String>>json("$[*].name")).containsExactly("Spain trip");
        api.as(old).delete("/api/v1/me").expect(204);

        // TestUsers gives every user the IdP subject equal to its id
        var again = accounts.loginOrCreate(
                new ExternalProfile(old.id().toString(), "user-" + old.id(), "Name " + old.id(), null), "en");

        assertThat(again).isNotEqualTo(old.id());
        var session = users.sessionFor(again);
        assertThat(api.as(session).get("/api/v1/projects").<List<String>>json("$[*].name")).containsExactly("Spain trip");
        assertThat(api.as(session).get("/api/v1/projects").<List<String>>json("$[*].color")).containsExactly("red");
    }
}
