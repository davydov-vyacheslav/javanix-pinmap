package com.javanix.pinmap.pin;

import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.portal.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import com.javanix.pinmap.testkit.TestUsers;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** The test profile has {@code pinmap.sample-data.enabled=false}: a new account starts without projects. */
@IntegrationTest
class SampleProjectOffTests {

    @Autowired Api api;
    @Autowired TestUsers users;

    @Test
    void aNewAccountStartsWithoutProjectsWhenTheSampleIsOff() {
        var user = users.create();

        assertThat(api.as(user).get("/api/v1/projects").expect(200).<List<Object>>json("$")).isEmpty();
    }
}
