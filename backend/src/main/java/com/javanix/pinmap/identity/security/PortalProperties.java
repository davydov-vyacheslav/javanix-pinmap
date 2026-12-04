package com.javanix.pinmap.identity.security;

import java.net.URI;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** {@code pinmap.portal.*}: {@code appsUrl} is the public URL of the portal's {@code apps.json}, null without a switcher. */
@ConfigurationProperties("pinmap.portal")
public record PortalProperties(URI appsUrl) {

    public PortalProperties {
        if (appsUrl != null && (!List.of("http", "https").contains(appsUrl.getScheme()) || appsUrl.getHost() == null
                || appsUrl.getUserInfo() != null)) {
            throw new IllegalArgumentException(
                    "pinmap.portal.apps-url must be an http or https URL with a host and no user info");
        }
    }
}
