package com.javanix.pinmap.geo.internal.search;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import com.javanix.pinmap.common.InvalidRequestException;
import com.javanix.pinmap.geo.GeoFixture;
import com.javanix.pinmap.geo.internal.CityEntity;
import com.javanix.pinmap.testkit.IntegrationTest;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class CitySearchTest {

    @Autowired CitySearch search;
    @Autowired CityRepository cities;
    @Autowired DatasetRepository datasets;

    @BeforeEach
    void loadFixture() {
        GeoFixture.load(cities, datasets, "v1");
    }

    @Test
    void searchByPrefixFindsCityWithItsId() {
        List<CityEntity> found = search.byPrefix("Bilb", null, 10);

        assertThat(found).extracting(CityEntity::getName, CityEntity::getGeonamesId, CityEntity::getCountryCode)
                .containsExactly(tuple("Bilbao", 3128026L, "ES"));
    }

    @Test
    void namesakesCarryRegionNamesAndComeMostPopulatedFirst() {
        List<CityEntity> found = search.byPrefix("springfield", null, 10);

        assertThat(found).extracting(CityEntity::getRegion).containsExactly("Massachusetts", "Illinois", "Oregon");
        assertThat(found.get(2).getPopulation()).isNull();
    }

    @Test
    void searchCanBeLimitedToACountry() {
        assertThat(search.byPrefix("bi", "es", 10)).extracting(CityEntity::getName).containsExactly("Bilbao");
        assertThat(search.byPrefix("bar", "es", 10)).extracting(CityEntity::getName).containsExactly("Barakaldo");
        assertThat(search.byPrefix("spring", "ES", 10)).isEmpty();
    }

    @Test
    void searchFindsAnAlternateNameAndReturnsThePrimaryName() {
        assertThat(search.byPrefix("Gorliz", null, 10)).extracting(CityEntity::getName).containsExactly("Elexalde");
        assertThat(search.byPrefix("górl", null, 10)).extracting(CityEntity::getName).containsExactly("Elexalde");
        assertThat(search.byPrefix("мюнх", null, 10)).extracting(CityEntity::getName).containsExactly("München");
    }

    @Test
    void onlineSearchStillKnowsNamesInEveryScript() {
        assertThat(search.byPrefix("بلب", null, 10)).extracting(CityEntity::getName).containsExactly("Bilbao");
    }

    @Test
    void searchWorksWithoutAccents() {
        assertThat(search.byPrefix("Munch", null, 10)).extracting(CityEntity::getName).containsExactly("München");
        assertThat(search.byPrefix("Münch", null, 10)).extracting(CityEntity::getName).containsExactly("München");
    }

    @Test
    void primaryNameMatchesComeBeforeAlternateNameMatches() {
        // Elexalde is far more populated, but only Gorlitzer starts with "gorli" in its primary name
        assertThat(search.byPrefix("gorli", null, 10)).extracting(CityEntity::getName).containsExactly("Gorlitzer", "Elexalde");
    }

    @Test
    void searchOnlyMatchesTheStartOfAName() {
        assertThat(search.byPrefix("ilbao", null, 10)).isEmpty();
    }

    @Test
    void searchTreatsWildcardsAsPlainText() {
        assertThat(search.byPrefix("B_lbao", null, 10)).isEmpty();
        assertThat(search.byPrefix("%%", null, 10)).isEmpty();
        assertThat(search.byPrefix("!!", null, 10)).isEmpty();
    }

    @Test
    void aQueryOfLessThanTwoCharactersAfterTrimmingIsRejected() {
        for (var query : new String[] {"", " ", "  ", "\t\n", " a ", "b"}) {
            assertThatThrownBy(() -> search.byPrefix(query, null, 10)).as("[" + query + "]")
                    .isInstanceOf(InvalidRequestException.class);
        }
    }

    @Test
    void aTwoCharacterQueryMatchesThePrimaryNameOnly() {
        // "Bi" starts the primary name of Bilbao
        assertThat(search.byPrefix("Bi", null, 10)).extracting(CityEntity::getName).containsExactly("Bilbao");
        // "mu" starts the alternate names Munich and munchen of München, but not its primary name: nothing
        assertThat(search.byPrefix("mu", null, 10)).isEmpty();
        // three characters match any name again
        assertThat(search.byPrefix("gor", null, 10)).extracting(CityEntity::getName).contains("Elexalde");
    }

    @Test
    void versionIsReadFromTheDataset() {
        assertThat(search.citiesVersion()).contains("v1");
    }
}
