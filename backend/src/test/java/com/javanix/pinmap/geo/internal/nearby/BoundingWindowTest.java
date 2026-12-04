package com.javanix.pinmap.geo.internal.nearby;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.Test;

class BoundingWindowTest {

    @Test
    void smallRadiusInTheMiddleIsOneRangeAroundThePoint() {
        var w = BoundingWindow.of(43.26, -2.93, 10);

        assertThat(w.lonRanges()).hasSize(1);
        assertThat(w.minLat()).isCloseTo(43.26 - 0.0899, within(0.001));
        assertThat(w.maxLat()).isCloseTo(43.26 + 0.0899, within(0.001));
        assertThat(w.first().min()).isLessThan(-2.93).isGreaterThan(-3.2);
        assertThat(w.first().max()).isGreaterThan(-2.93).isLessThan(-2.6);
        assertThat(w.second().min()).isGreaterThan(w.second().max()); // the unused second range is empty
    }

    @Test
    void windowWidensInLongitudeAwayFromTheEquator() {
        var equator = BoundingWindow.of(0, 0, 50);
        var north = BoundingWindow.of(60, 0, 50);

        assertThat(north.first().max()).isGreaterThan(equator.first().max() * 1.5);
    }

    @Test
    void wrapsAcrossTheAntimeridianFromTheEast() {
        var w = BoundingWindow.of(64.7, 179.8, 20);

        assertThat(w.lonRanges()).hasSize(2);
        assertThat(w.first().max()).isEqualTo(180);
        assertThat(w.second().min()).isEqualTo(-180);
        assertThat(w.second().max()).isBetween(-180.0, -179.0);
    }

    @Test
    void wrapsAcrossTheAntimeridianFromTheWest() {
        var w = BoundingWindow.of(-10, -179.9, 50);

        assertThat(w.lonRanges()).hasSize(2);
        assertThat(w.first().min()).isBetween(179.0, 180.0);
        assertThat(w.first().max()).isEqualTo(180);
        assertThat(w.second().min()).isEqualTo(-180);
    }

    @Test
    void nearAPoleEveryLongitudeIsIncluded() {
        for (double lat : new double[] {89.9, -89.9, 90, -90}) {
            var w = BoundingWindow.of(lat, 12, 100);

            assertThat(w.lonRanges()).containsExactly(new BoundingWindow.LonRange(-180, 180));
            assertThat(w.minLat()).isBetween(-90.0, 90.0);
            assertThat(w.maxLat()).isBetween(-90.0, 90.0);
        }
    }

    @Test
    void latitudeIsClampedAtThePoles() {
        assertThat(BoundingWindow.of(89.95, 0, 100).maxLat()).isEqualTo(90);
        assertThat(BoundingWindow.of(-89.95, 0, 100).minLat()).isEqualTo(-90);
    }

    @Test
    void windowCoversEveryPointWithinTheRadius() {
        // a point 100 km due east at 50 degrees north must be inside the window of its origin
        double lat = 50;
        double dLon = 100 / (BoundingWindow.EARTH_RADIUS_KM * Math.PI / 180 * Math.cos(Math.toRadians(lat)));
        var w = BoundingWindow.of(lat, 10, 100);

        assertThat(w.first().max()).isGreaterThanOrEqualTo(10 + dLon);
        assertThat(w.first().min()).isLessThanOrEqualTo(10 - dLon);
    }
}
