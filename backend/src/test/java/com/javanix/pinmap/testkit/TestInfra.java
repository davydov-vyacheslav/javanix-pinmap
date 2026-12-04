package com.javanix.pinmap.testkit;

import com.javanix.pinmap.identity.internal.persistence.CredentialRepository;
import com.javanix.pinmap.identity.internal.persistence.UserRepository;
import com.javanix.pinmap.settings.internal.UserSettingsRepository;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Bean;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.DynamicPropertyRegistrar;
import org.springframework.test.web.servlet.MockMvc;

@TestConfiguration(proxyBeanMethods = false)
public class TestInfra {

    @Bean(destroyMethod = "stop")
    OidcStub oidcStub() {
        return new OidcStub();
    }

    @Bean
    DynamicPropertyRegistrar idpProperties(OidcStub idp) {
        return registry -> {
            registry.add("pinmap.auth.idp.issuer", idp::issuer);
            registry.add("pinmap.auth.idp.client-id", () -> OidcStub.CLIENT_ID);
            registry.add("pinmap.auth.idp.client-secret", () -> OidcStub.CLIENT_SECRET);
        };
    }

    @Bean
    TestUsers testUsers(SessionRepository<?> sessions, UserRepository users,
            CredentialRepository credentials, UserSettingsRepository settings,
            ApplicationEventPublisher events) {
        return new TestUsers(sessions, users, credentials, settings, events);
    }

    @Bean
    Api api(MockMvc mvc) {
        return new Api(mvc);
    }
}
