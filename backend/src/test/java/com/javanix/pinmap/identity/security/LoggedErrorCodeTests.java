package com.javanix.pinmap.identity.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** The log line of a failed sign-in carries a standard OAuth error code or "other", never a value of the request. */
class LoggedErrorCodeTests {

    @Test
    void aStandardCodeIsLogged() {
        assertThat(SecurityConfig.loggedErrorCode("access_denied")).isEqualTo("access_denied");
        assertThat(SecurityConfig.loggedErrorCode("invalid_state_parameter")).isEqualTo("invalid_state_parameter");
    }

    @Test
    void anythingElseIsOther() {
        assertThat(SecurityConfig.loggedErrorCode("x".repeat(5000))).isEqualTo("other");
        assertThat(SecurityConfig.loggedErrorCode("access_denied\nINFO forged line")).isEqualTo("other");
        assertThat(SecurityConfig.loggedErrorCode("")).isEqualTo("other");
        assertThat(SecurityConfig.loggedErrorCode(null)).isEqualTo("other");
    }
}
