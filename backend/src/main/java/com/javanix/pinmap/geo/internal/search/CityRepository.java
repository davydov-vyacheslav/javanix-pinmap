package com.javanix.pinmap.geo.internal.search;

import com.javanix.pinmap.geo.internal.CityEntity;
import jakarta.persistence.QueryHint;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;

public interface CityRepository extends JpaRepository<CityEntity, Long> {

    /** Statement timeout of the public geo queries, in milliseconds: a slow query must give its connection back. */
    String PUBLIC_QUERY_TIMEOUT_MS = "3000";

    // '!' escapes the LIKE wildcards of the user's text. search_names is ',name,ascii name,alternate names,': a match
    // right after a comma is the start of a name. A primary-name match comes first, then the most populated.
    // The plan on 170 thousand rows: the pattern holds a trigram of at least three characters, so the GIN index on
    // search_names finds the candidates and only those are sorted. The two-character query below has no trigram, so it
    // is limited to the beginning of the primary name (a scan of one column, no sort of a large result).
    @Query("""
            select c from CityEntity c
            where c.searchNames like :anyName escape '!'
              and (cast(:country as string) is null or c.countryCode = :country)
            order by case when lower(c.name) like :primaryName escape '!' then 0 else 1 end,
                     c.population desc nulls last, c.name
            """)
    @QueryHints(@QueryHint(name = "jakarta.persistence.query.timeout", value = PUBLIC_QUERY_TIMEOUT_MS))
    List<CityEntity> search(String anyName, String primaryName, String country, Pageable limit);

    /**
     * The whole table for the index export, as a projection read with a cursor (fetch size), so that the rows are
     * not buffered by the driver and no entity is kept. The export is built once per dataset version.
     */
    @Query("""
            select new com.javanix.pinmap.geo.internal.search.CityRow(c.geonamesId, c.name, c.countryCode, c.lat, c.lon,
                                                                       c.region, c.population, c.searchNames)
            from CityEntity c order by c.geonamesId
            """)
    @QueryHints({@QueryHint(name = "org.hibernate.fetchSize", value = "1000"),
            @QueryHint(name = "jakarta.persistence.query.timeout", value = "120000")})
    Stream<CityRow> streamIndexRows();
}
