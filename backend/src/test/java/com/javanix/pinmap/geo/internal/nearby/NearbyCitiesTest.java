package com.javanix.pinmap.geo.internal.nearby;

import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.pinmap.geo.GeoFixture;
import com.javanix.pinmap.geo.internal.search.CityRepository;
import com.javanix.pinmap.geo.internal.search.DatasetRepository;
import com.javanix.pinmap.testkit.IntegrationTest;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class NearbyCitiesTest {

    @Autowired NearbyCities nearby;
    @Autowired CityRepository cities;
    @Autowired DatasetRepository datasets;

    @BeforeEach
    void loadFixture() {
        GeoFixture.load(cities, datasets, "v1");
    }

    @Test
    void listsCitiesWithinRadiusNearestFirst() {
        List<NearbyHit> found = nearby.find(43.26271, -2.92528, 10, 20);

        assertThat(found).extracting(h -> h.city().getName()).containsExactly("Bilbao", "Barakaldo");
        assertThat(found.get(0).distanceKm()).isLessThan(0.01);
        assertThat(found.get(1).distanceKm()).isBetween(5.0, 9.0);
    }

    @Test
    void widerRadiusIncludesFartherCities() {
        List<NearbyHit> found = nearby.find(43.26271, -2.92528, 50, 20);

        assertThat(found).extracting(h -> h.city().getName()).containsExactly("Bilbao", "Barakaldo", "Elexalde");
        assertThat(found.get(2).distanceKm()).isBetween(15.0, 19.0);
    }

    @Test
    void distanceAgreesWithAnIndependentComputation() {
        // spherical law of cosines, a different formula from the haversine of the query
        double lat1 = 43.26271;
        double lon1 = -2.92528;
        for (NearbyHit hit : nearby.find(lat1, lon1, 50, 20)) {
            double lat2 = Math.toRadians(hit.city().getLat());
            double dLon = Math.toRadians(hit.city().getLon() - lon1);
            double cos = Math.sin(Math.toRadians(lat1)) * Math.sin(lat2)
                    + Math.cos(Math.toRadians(lat1)) * Math.cos(lat2) * Math.cos(dLon);
            double reference = BoundingWindow.EARTH_RADIUS_KM * Math.acos(Math.min(1, cos));
            assertThat(hit.distanceKm()).isBetween(reference - 0.05, reference + 0.05);
        }
    }

    @Test
    void emptyInTheOpenSea() {
        assertThat(nearby.find(0.0, -30.0, 100, 20)).isEmpty();
    }

    @Test
    void honoursTheLimit() {
        assertThat(nearby.find(43.26271, -2.92528, 50, 1)).hasSize(1);
    }

    @Test
    void aCityJustOutsideTheRadiusIsLeftOut() {
        // Elexalde is about 17 km from Bilbao
        assertThat(nearby.find(43.26271, -2.92528, 10, 20)).extracting(h -> h.city().getName()).doesNotContain("Elexalde");
        assertThat(nearby.find(43.26271, -2.92528, 18.5, 20)).extracting(h -> h.city().getName()).contains("Elexalde");
    }

    @Test
    void crossesTheAntimeridianFromBothSides() {
        assertThat(nearby.find(64.7, 179.8, 20, 20)).extracting(h -> h.city().getName()).containsExactly("Eastside", "Westside");
        assertThat(nearby.find(64.7, -179.9, 35, 20)).extracting(h -> h.city().getName()).containsExactly("Eastside", "Westside");
    }

    @Test
    void worksNearThePoles() {
        assertThat(nearby.find(89.9, 0, 100, 20)).isEmpty();
        assertThat(nearby.find(-89.9, 100, 100, 20)).isEmpty();
    }
}
