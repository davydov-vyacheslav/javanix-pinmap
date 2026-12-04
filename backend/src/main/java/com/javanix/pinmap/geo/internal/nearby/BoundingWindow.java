package com.javanix.pinmap.geo.internal.nearby;

import java.util.List;

/**
 * The latitude band and the longitude ranges that contain every point within a radius of a point. A cheap pre-filter for
 * the distance query; pure Java, no database. The longitude may wrap across the antimeridian (two ranges), and near a
 * pole the window covers every longitude.
 */
public record BoundingWindow(double minLat, double maxLat, List<LonRange> lonRanges) {

    /** Mean earth radius in km (the haversine of {@link NearbyCities} uses the same one). */
    public static final double EARTH_RADIUS_KM = 6371.0088;

    private static final double KM_PER_DEGREE = EARTH_RADIUS_KM * Math.PI / 180;

    public record LonRange(double min, double max) {
    }

    public static BoundingWindow of(double lat, double lon, double radiusKm) {
        double dLat = radiusKm / KM_PER_DEGREE;
        double minLat = Math.max(-90, lat - dLat);
        double maxLat = Math.min(90, lat + dLat);
        // the longitude window is widest at the latitude of the band farthest from the equator
        double cosLat = Math.cos(Math.toRadians(Math.max(Math.abs(minLat), Math.abs(maxLat))));
        double dLon = cosLat < 1e-6 ? 360 : radiusKm / (KM_PER_DEGREE * cosLat);
        if (dLon >= 180) {
            return new BoundingWindow(minLat, maxLat, List.of(new LonRange(-180, 180)));
        }
        double lo = lon - dLon;
        double hi = lon + dLon;
        if (lo < -180) {
            return new BoundingWindow(minLat, maxLat, List.of(new LonRange(lo + 360, 180), new LonRange(-180, hi)));
        }
        if (hi > 180) {
            return new BoundingWindow(minLat, maxLat, List.of(new LonRange(lo, 180), new LonRange(-180, hi - 360)));
        }
        return new BoundingWindow(minLat, maxLat, List.of(new LonRange(lo, hi)));
    }

    /** The first longitude range. */
    public LonRange first() {
        return lonRanges.getFirst();
    }

    /** The second range, or an empty one (min above max) when the window does not wrap. */
    public LonRange second() {
        return lonRanges.size() > 1 ? lonRanges.get(1) : new LonRange(1, 0);
    }
}
