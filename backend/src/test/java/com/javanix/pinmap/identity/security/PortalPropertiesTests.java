package com.javanix.pinmap.identity.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;

class PortalPropertiesTests {

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(PortalProperties.class)
    static class Props {
    }

    private final ApplicationContextRunner runner = new ApplicationContextRunner().withUserConfiguration(Props.class);

    @Test
    void unsetAndEmptyMeanNoSwitcherAndNoCspOrigin() {
        // the empty value is what application.yaml yields when PINMAP_PORTAL_APPS_URL is not set
        for (var runnerWith : new ApplicationContextRunner[] {runner, runner.withPropertyValues("pinmap.portal.apps-url=")}) {
            runnerWith.run(context -> {
                var portal = context.getBean(PortalProperties.class);
                assertThat(portal.appsUrl()).isNull();
                assertThat(SecurityConfig.contentSecurityPolicy(portal)).doesNotContain("example")
                        .contains("connect-src 'self';");
            });
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"ftp://auth.example.com/apps.json", "javascript:alert(1)", "//auth.example.com/apps.json",
            "/apps.json", "http:foo", "https://user@auth.example.com/apps.json", "https://user:pw@auth.example.com/"})
    void aNonHttpUrlFailsStartup(String value) {
        runner.withPropertyValues("pinmap.portal.apps-url=" + value).run(context -> assertThat(context).hasFailed());
    }

    @Test
    void cspGainsOnlyTheOriginOfTheUrl() {
        runner.withPropertyValues("pinmap.portal.apps-url=https://auth.example.com:8443/apps.json").run(context -> {
            var csp = SecurityConfig.contentSecurityPolicy(context.getBean(PortalProperties.class));
            assertThat(csp).contains("img-src 'self' data: blob: https://avatars.githubusercontent.com https://auth.example.com:8443;")
                    .contains("connect-src 'self' https://auth.example.com:8443;")
                    .doesNotContain("apps.json");
        });
    }
}
