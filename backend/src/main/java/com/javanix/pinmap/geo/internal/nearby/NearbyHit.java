package com.javanix.pinmap.geo.internal.nearby;

import com.javanix.pinmap.geo.internal.CityEntity;

public record NearbyHit(CityEntity city, double distanceKm) {
}
