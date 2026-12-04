package com.javanix.pinmap.geo.internal.search;

/** One city as the index export reads it: a projection, so that no entity stays in a persistence context. */
public record CityRow(long geonamesId, String name, String countryCode, double lat, double lon, String region,
        Long population, String searchNames) {
}
