package com.javanix.pinmap.geo;

import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.pinmap.geo.internal.search.CityRepository;
import com.javanix.pinmap.geo.internal.search.DatasetRepository;
import com.javanix.portal.testkit.Api;
import com.javanix.pinmap.testkit.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class GeoApiTests {

    @Autowired Api api;
    @Autowired CityRepository cities;
    @Autowired DatasetRepository datasets;

    @BeforeEach
    void loadFixture() {
        GeoFixture.load(cities, datasets, "v1");
    }

    @Test
    void anonymousSearchWorks() {
        var res = api.get("/api/v1/geo/cities?q=Bilb").expect(200);

        assertThat(res.<String>json("$[0].name")).isEqualTo("Bilbao");
    }

    @Test
    void anonymousNearbyWorksAndCreatesNoSession() {
        var res = api.get("/api/v1/geo/cities/nearby?lat=43.26271&lon=-2.92528").expect(200);

        assertThat(res.<String>json("$[0].city.name")).isEqualTo("Bilbao");
        assertThat(res.<Double>json("$[0].distanceKm")).isLessThan(0.01);
        assertThat(res.header("Set-Cookie") == null || !res.header("Set-Cookie").contains("SESSION")).isTrue();
    }

    @Test
    void radiusAboveTheCapIsRejected() {
        api.get("/api/v1/geo/cities/nearby?lat=43&lon=-2&radiusKm=101").expectProblem(400, "validation");
    }

    @Test
    void shortQueryIsRejected() {
        api.get("/api/v1/geo/cities?q=a").expectProblem(400, "validation");
    }

    @Test
    void aBlankQueryIsRejectedEvenWhenItIsLongEnough() {
        // two spaces pass the contract's minLength, but would match every city once trimmed
        api.get("/api/v1/geo/cities?q={q}", "  ").expectProblem(400, "validation");
        api.get("/api/v1/geo/cities?q={q}", " a ").expectProblem(400, "validation");
    }

    @Test
    void aTwoCharacterQueryFindsPrimaryNamesOnly() {
        assertThat(api.get("/api/v1/geo/cities?q=Bi").expect(200).<String>json("$[0].name")).isEqualTo("Bilbao");
        // "mu" starts the alternate names Munich and munchen of München, not its primary name
        assertThat(api.get("/api/v1/geo/cities?q=mu").expect(200).<java.util.List<?>>json("$")).isEmpty();
    }

    @Test
    void exportAnswers304ForTheCurrentEtag() {
        var first = api.get("/api/v1/geo/cities/export").expect(200);
        var etag = first.header("ETag");
        assertThat(etag).isEqualTo("\"v1\"");

        api.withHeader("If-None-Match", etag).get("/api/v1/geo/cities/export").expect(304);
    }
}
