package com.javanix.pinmap.geo.internal.nearby;

import com.javanix.pinmap.geo.internal.CityEntity;
import jakarta.persistence.EntityManager;
import java.util.List;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Cities within a radius of a point, nearest first. The ONLY class with a distance formula (haversine, as JPQL with
 * parameters, not native SQL); {@link BoundingWindow} narrows the rows with the index on (lat, lon) first. Nothing outside
 * {@code geo.internal.nearby} may hold a geo formula (docs/REVIEW_LESSONS.md, ArchitectureTests).
 */
@Component
public class NearbyCities {

    // great-circle distance in km; the haversine argument is capped at 1 against rounding. :rad converts degrees to radians.
    private static final String DISTANCE = """
            (2 * %s * asin(sqrt(least(1.0,
                power(sin((c.lat - :lat) * :rad / 2), 2)
                + :cosLat * cos(c.lat * :rad) * power(sin((c.lon - :lon) * :rad / 2), 2)))))
            """.formatted(BoundingWindow.EARTH_RADIUS_KM);

    private static final String QUERY = """
            select c, %1$s from CityEntity c
            where c.lat between :minLat and :maxLat
              and ((c.lon between :lon1Min and :lon1Max) or (c.lon between :lon2Min and :lon2Max))
              and %1$s <= :radius
            order by %1$s, c.population desc nulls last
            """.formatted(DISTANCE);

    private final EntityManager entityManager;

    NearbyCities(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Transactional(readOnly = true)
    public List<NearbyHit> find(double lat, double lon, double radiusKm, int limit) {
        var window = BoundingWindow.of(lat, lon, radiusKm);
        var first = window.first();
        var second = window.second();
        List<Object[]> rows = entityManager.createQuery(QUERY, Object[].class)
                .setParameter("lat", lat)
                .setParameter("lon", lon)
                .setParameter("rad", Math.PI / 180)
                .setParameter("cosLat", Math.cos(Math.toRadians(lat)))
                .setParameter("minLat", window.minLat())
                .setParameter("maxLat", window.maxLat())
                .setParameter("lon1Min", first.min())
                .setParameter("lon1Max", first.max())
                .setParameter("lon2Min", second.min())
                .setParameter("lon2Max", second.max())
                .setParameter("radius", radiusKm)
                .setMaxResults(limit)
                // a public query: it gives its connection back after the timeout (the handler answers 503)
                .setHint("jakarta.persistence.query.timeout", 3000)
                .getResultList();
        return rows.stream().map(r -> new NearbyHit((CityEntity) r[0], ((Number) r[1]).doubleValue())).toList();
    }
}
