package com.javanix.pinmap.geo.internal.web;

import com.javanix.pinmap.api.GeoApi;
import com.javanix.pinmap.api.model.City;
import com.javanix.pinmap.api.model.NearbyCity;
import com.javanix.pinmap.geo.internal.CityEntity;
import com.javanix.pinmap.geo.internal.nearby.NearbyCities;
import com.javanix.pinmap.geo.internal.search.CitySearch;
import java.util.List;
import java.util.Optional;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

@RestController
class GeoController implements GeoApi {

    private static final MediaType NDJSON = MediaType.parseMediaType("application/x-ndjson");

    private final CitySearch search;
    private final NearbyCities nearby;
    private final CityIndexExporter exporter;

    GeoController(CitySearch search, NearbyCities nearby, CityIndexExporter exporter) {
        this.search = search;
        this.nearby = nearby;
        this.exporter = exporter;
    }

    @Override
    public ResponseEntity<List<City>> searchCities(String q, String countryCode, Integer limit) {
        return ResponseEntity.ok(search.byPrefix(q, countryCode, limit).stream().map(GeoController::toCity).toList());
    }

    @Override
    public ResponseEntity<List<NearbyCity>> findCitiesNearby(Double lat, Double lon, Double radiusKm, Integer limit) {
        return ResponseEntity.ok(nearby.find(lat, lon, radiusKm, limit).stream()
                .map(hit -> new NearbyCity(toCity(hit.city()), hit.distanceKm())).toList());
    }

    @Override
    public ResponseEntity<Resource> exportCities(String ifNoneMatch) {
        Optional<String> etag = exporter.currentEtag();
        if (etag.isEmpty()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        }
        if (etag.get().equals(ifNoneMatch)) {
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED).eTag(etag.get()).build();
        }
        return exporter.current()
                .map(index -> ResponseEntity.ok()
                        .eTag(index.etag())
                        .header(HttpHeaders.CONTENT_ENCODING, "gzip")
                        .cacheControl(CacheControl.noCache())
                        .contentType(NDJSON)
                        .<Resource>body(new FileSystemResource(index.file())))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build());
    }

    private static City toCity(CityEntity c) {
        return new City(c.getGeonamesId(), c.getName(), c.getCountryCode(), c.getLat(), c.getLon())
                .region(c.getRegion())
                .population(c.getPopulation());
    }
}
