package com.javanix.pinmap.geo.internal.web;

import com.javanix.pinmap.api.model.CityIndexEntry;
import com.javanix.pinmap.geo.internal.search.CitySearch;
import java.io.BufferedOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.zip.GZIPOutputStream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/**
 * Builds the gzip NDJSON city index once per dataset version (the ETag) and serves it from a temporary file.
 * The rows are read as a projection with a cursor and written to the file as a stream, so the heap holds one row at a
 * time and the endpoint, which is public, cannot exhaust it. Requests that arrive while the index is built wait for
 * that one build (single flight). The previous generation of the file is kept until the next one replaces it, so a
 * response that is still being written is not cut when the version changes.
 */
@Component
class CityIndexExporter {

    private static final Logger log = LoggerFactory.getLogger(CityIndexExporter.class);

    /** A sanity bound for the compressed file (about 8 MB for 170 thousand cities): the temporary directory is small. */
    static final long MAX_BYTES = 40L * 1024 * 1024;

    record CityIndex(String etag, Path file) {
    }

    private final CitySearch cities;
    private final JsonMapper json;
    private final Object buildLock = new Object();
    private final AtomicInteger builds = new AtomicInteger();

    private volatile CityIndex cached;
    private Path previousFile;

    CityIndexExporter(CitySearch cities, JsonMapper json) {
        this.cities = cities;
        this.json = json;
    }

    /** The current version as an ETag, or empty while no data is loaded. */
    Optional<String> currentEtag() {
        return cities.citiesVersion().map(version -> "\"" + version + "\"");
    }

    Optional<CityIndex> current() {
        Optional<String> etag = currentEtag();
        if (etag.isEmpty()) {
            return Optional.empty();
        }
        CityIndex index = cached;
        if (index == null || !index.etag().equals(etag.get())) {
            synchronized (buildLock) {
                index = cached;
                if (index == null || !index.etag().equals(etag.get())) {
                    index = new CityIndex(etag.get(), build());
                    replace(index);
                }
            }
        }
        return Optional.of(index);
    }

    /** How many times the index was built (for tests: many first requests must cause one build). */
    int builds() {
        return builds.get();
    }

    private void replace(CityIndex next) {
        var old = cached;
        cached = next;
        if (previousFile != null) {
            deleteQuietly(previousFile);
        }
        previousFile = old == null ? null : old.file();
    }

    private Path build() {
        builds.incrementAndGet();
        Path file = null;
        try {
            file = Files.createTempFile("pinmap-city-index-", ".ndjson.gz");
            try (var out = new GZIPOutputStream(new BufferedOutputStream(Files.newOutputStream(file), 64 * 1024))) {
                cities.forEachIndexRow(city -> {
                    var entry = new CityIndexEntry(city.geonamesId(), city.name(), city.countryCode(), city.lat(), city.lon(),
                            IndexSearchNames.select(city.name(), city.searchNames()))
                            .region(city.region())
                            .population(city.population());
                    try {
                        out.write(json.writeValueAsBytes(entry));
                        out.write('\n');
                    } catch (IOException e) {
                        throw new UncheckedIOException(e);
                    }
                });
            }
            long size = Files.size(file);
            if (size > MAX_BYTES) {
                throw new IllegalStateException("The city index is " + size + " bytes, more than " + MAX_BYTES);
            }
            return file;
        } catch (IOException e) {
            deleteQuietly(file);
            throw new UncheckedIOException(e);
        } catch (RuntimeException e) {
            deleteQuietly(file);
            throw e;
        }
    }

    private static void deleteQuietly(Path file) {
        if (file == null) {
            return;
        }
        try {
            Files.deleteIfExists(file);
        } catch (IOException e) {
            log.warn("Could not delete {}", file.getFileName());
        }
    }
}
