package com.javanix.pinmap.geo.internal.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.javanix.pinmap.geo.GeoFixture;
import com.javanix.pinmap.geo.internal.DatasetEntity;
import com.javanix.pinmap.geo.internal.search.CityRepository;
import com.javanix.pinmap.geo.internal.search.DatasetRepository;
import com.javanix.pinmap.testkit.IntegrationTest;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.zip.GZIPInputStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@IntegrationTest
class CityIndexExporterTest {

    @Autowired CityIndexExporter exporter;
    @Autowired CityRepository cities;
    @Autowired DatasetRepository datasets;
    @Autowired JsonMapper json;

    @BeforeEach
    void loadFixture() {
        GeoFixture.load(cities, datasets, "v1");
    }

    @Test
    void indexIsGzipNdjsonWithOneCityPerLine() throws IOException {
        var index = exporter.current().orElseThrow();

        List<String> lines = gunzipLines(index.file());
        assertThat(lines).hasSize(10);
        assertThat(json.readTree(lines.get(0)).get("name").asString()).isEqualTo("München"); // ordered by id, 2867714 is the smallest
        assertThat(index.etag()).isEqualTo("\"v1\"");
    }

    @Test
    void linesCarryAShortListOfLatinAndCyrillicSearchNames() throws IOException {
        List<String> lines = gunzipLines(exporter.current().orElseThrow().file());

        assertThat(names(lines, 3121286L)).containsExactly("gorliz"); // the accent variant górliz collapses into gorliz
        assertThat(names(lines, 2867714L)).containsExactly("munich", "мюнхен"); // munchen is the primary name without accents
        assertThat(names(lines, 3128026L)).containsExactly("bilbo", "бильбао"); // Arabic and Chinese names stay out of the export
    }

    @Test
    void etagChangesWithTheDatasetVersion() {
        String before = exporter.current().orElseThrow().etag();

        datasets.deleteAllInBatch();
        datasets.save(new DatasetEntity("cities", "v2"));

        assertThat(exporter.current().orElseThrow().etag()).isNotEqualTo(before).isEqualTo("\"v2\"");
    }

    @Test
    void theIndexOfOneVersionIsBuiltOnceAndServedFromTheSameFile() {
        var first = exporter.current().orElseThrow();
        int builds = exporter.builds();

        var second = exporter.current().orElseThrow();

        assertThat(second.file()).isEqualTo(first.file());
        assertThat(exporter.builds()).isEqualTo(builds);
    }

    @Test
    void manyFirstRequestsBuildTheIndexOnce() throws Exception {
        // a version nobody has asked for yet: every thread finds the cache empty at the same moment
        datasets.deleteAllInBatch();
        datasets.save(new DatasetEntity("cities", "concurrent-" + UUID.randomUUID()));
        int builds = exporter.builds();
        int threads = 16;
        var start = new CountDownLatch(1);
        var pool = Executors.newFixedThreadPool(threads);
        try {
            var files = new ArrayList<java.util.concurrent.Future<Path>>();
            for (int i = 0; i < threads; i++) {
                files.add(pool.submit(() -> {
                    start.await();
                    return exporter.current().orElseThrow().file();
                }));
            }
            start.countDown();
            var distinct = new java.util.HashSet<Path>();
            for (var file : files) {
                distinct.add(file.get(30, TimeUnit.SECONDS));
            }
            assertThat(distinct).hasSize(1);
            assertThat(exporter.builds()).isEqualTo(builds + 1);
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void thePreviousFileSurvivesOneReplacementAndIsDeletedByTheNext() {
        var first = exporter.current().orElseThrow().file();
        for (var version : new String[] {"v2", "v3"}) {
            datasets.deleteAllInBatch();
            datasets.save(new DatasetEntity("cities", version));
            exporter.current().orElseThrow();
            if (version.equals("v2")) {
                assertThat(first).exists(); // a response still writing the old index is not cut
            }
        }

        assertThat(first).doesNotExist();
    }

    @Test
    void noIndexWhileNoDataIsLoaded() {
        datasets.deleteAllInBatch();

        assertThat(exporter.currentEtag()).isEmpty();
        assertThat(exporter.current()).isEmpty();
    }

    private List<String> names(List<String> lines, long geonamesId) {
        JsonNode line = lines.stream().map(json::readTree).filter(n -> n.get("geonamesId").asLong() == geonamesId)
                .findFirst().orElseThrow();
        return line.get("searchNames").valueStream().map(JsonNode::asString).toList();
    }

    private static List<String> gunzipLines(Path gzip) throws IOException {
        try (GZIPInputStream in = new GZIPInputStream(Files.newInputStream(gzip))) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8).lines().toList();
        }
    }
}
