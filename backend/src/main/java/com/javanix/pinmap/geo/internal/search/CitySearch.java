package com.javanix.pinmap.geo.internal.search;

import com.javanix.pinmap.common.InvalidRequestException;
import com.javanix.pinmap.common.Violation;
import com.javanix.pinmap.geo.internal.CityEntity;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.function.Consumer;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Classic JPA reads of the cities: name search, the dataset version and the stream for the index export. No distance formulas here. */
@Service
public class CitySearch {

    /** Shorter than this (after trimming) is rejected: it would match nearly every city. */
    static final int MIN_QUERY = 2;
    /** Up to this length a query matches the beginning of the primary name only. */
    static final int PRIMARY_ONLY_UP_TO = 2;

    private static final String CITIES = "cities";

    private final CityRepository cities;
    private final DatasetRepository datasets;

    CitySearch(CityRepository cities, DatasetRepository datasets) {
        this.cities = cities;
        this.datasets = datasets;
    }

    /**
     * Cities whose name starts with the query. A two-character query matches the primary name only (cheap and
     * bounded); a longer one matches the beginning of any name, in any script.
     *
     * @throws InvalidRequestException when the query has fewer than two characters once white space is removed
     */
    @Transactional(readOnly = true)
    public List<CityEntity> byPrefix(String query, String countryCode, int limit) {
        var text = query == null ? "" : query.strip();
        if (text.codePointCount(0, text.length()) < MIN_QUERY) {
            throw new InvalidRequestException(List.of(new Violation("q", "must have at least " + MIN_QUERY + " characters")));
        }
        String escaped = escapeLike(text.toLowerCase(Locale.ROOT));
        boolean primaryOnly = text.codePointCount(0, text.length()) <= PRIMARY_ONLY_UP_TO;
        String anyName = primaryOnly ? "," + escaped + "%" : "%," + escaped + "%";
        return cities.search(anyName, escaped + "%",
                countryCode == null ? null : countryCode.toUpperCase(Locale.ROOT), PageRequest.of(0, limit));
    }

    /** Version of the loaded cities, written by the ops Job together with the data. */
    @Transactional(readOnly = true)
    public Optional<String> citiesVersion() {
        return datasets.findById(CITIES).map(d -> d.getVersion());
    }

    /** Every city as a projection, in id order, read with a cursor; the caller consumes it row by row. */
    @Transactional(readOnly = true)
    public void forEachIndexRow(Consumer<CityRow> action) {
        try (var all = cities.streamIndexRows()) {
            all.forEach(action);
        }
    }

    private static String escapeLike(String value) {
        return value.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }
}
