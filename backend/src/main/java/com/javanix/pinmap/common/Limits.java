package com.javanix.pinmap.common;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * What one user may store and send (properties {@code pinmap.limits.*}). The service is public and sign-up is open, so
 * every collection and every request body has a bound; beyond it the answer is 422 {@code limit_reached} or 413.
 * The bounds also keep the responses that list a whole project, or the whole account, small enough for the 96 MB heap.
 */
@ConfigurationProperties("pinmap.limits")
public record Limits(
        @DefaultValue("200") int maxProjects,
        @DefaultValue("500") int maxPins,
        @DefaultValue("1500") int maxConnections,
        @DefaultValue("1048576") int maxBodyBytes) {

    public static final String LIMIT_REACHED = "limit_reached";
}
