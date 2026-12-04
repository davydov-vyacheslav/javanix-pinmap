package com.javanix.pinmap.geo;

import com.javanix.pinmap.geo.internal.CityEntity;
import com.javanix.pinmap.geo.internal.DatasetEntity;
import com.javanix.pinmap.geo.internal.search.CityRepository;
import com.javanix.pinmap.geo.internal.search.DatasetRepository;
import java.util.Locale;

/** A fixed set of cities with the given dataset version. The geo tests are the only ones that touch the cities table. */
public final class GeoFixture {

    private GeoFixture() {
    }

    public static void load(CityRepository cities, DatasetRepository datasets, String version) {
        cities.deleteAllInBatch();
        datasets.deleteAllInBatch();
        city(cities, 3128026, "Bilbao", "Bilbao", "Bilbo,بلباو,毕尔巴鄂,Бильбао", "ES", "Basque Country", 43.26271, -2.92528, 345821L);
        city(cities, 3128760, "Barakaldo", "Barakaldo", "", "ES", "Basque Country", 43.29561, -2.99715, 100369L);
        // GeoNames calls this place Elexalde and lists Gorliz among its alternate names; about 17 km north of Bilbao
        city(cities, 3121286, "Elexalde", "Elexalde", "Elexalde,Gorliz,Górliz", "ES", "Basque Country", 43.4149, -2.93678, 5683L);
        city(cities, 4250542, "Springfield", "Springfield", "", "US", "Illinois", 39.80172, -89.64371, 114230L);
        city(cities, 4951788, "Springfield", "Springfield", "", "US", "Massachusetts", 42.10148, -72.58981, 153552L);
        city(cities, 5173052, "Springfield", "Springfield", "", "US", "Oregon", 44.04624, -123.02200, null);
        city(cities, 9000001, "Westside", "Westside", "", "RU", "Chukotka", 64.7, 179.5, 100L);
        city(cities, 9000002, "Eastside", "Eastside", "", "RU", "Chukotka", 64.7, -179.95, 100L);
        city(cities, 2867714, "München", "Munchen", "Munich,Мюнхен", "DE", "Bavaria", 48.13743, 11.57549, 1260391L);
        city(cities, 9000003, "Gorlitzer", "Gorlitzer", "", "PL", "Lesser Poland", 49.65, 21.16, 100L); // primary name starts like Gorliz
        datasets.save(new DatasetEntity("cities", version));
    }

    // search_names the way the ops Job builds it: ',name,ascii name,alternate names,' in lower case
    private static void city(CityRepository cities, long id, String name, String asciiName, String alternateNames,
            String country, String region, double lat, double lon, Long population) {
        var searchNames = ("," + name + "," + asciiName + "," + alternateNames + ",").toLowerCase(Locale.ROOT);
        cities.save(new CityEntity(id, name, asciiName, country, region, lat, lon, population, searchNames));
    }
}
