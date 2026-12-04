-- Run by geonames.sh in a single transaction (psql -1). The files are in /tmp/geonames. The tables cities and datasets are
-- in the public schema of the application database (created by its Flyway migration).

CREATE TEMP TABLE stage_cities (
    geonameid bigint, name text, asciiname text, alternatenames text,
    latitude double precision, longitude double precision,
    feature_class text, feature_code text, country_code text, cc2 text,
    admin1_code text, admin2_code text, admin3_code text, admin4_code text,
    population bigint, elevation text, dem text, timezone text, modified text
) ON COMMIT DROP;

CREATE TEMP TABLE stage_admin1 (code text, name text, ascii_name text, geonameid bigint) ON COMMIT DROP;

-- Tab separated, no quoting (the quote character is one that never occurs).
\copy stage_cities FROM '/tmp/geonames/cities.txt' WITH (FORMAT csv, DELIMITER E'\t', QUOTE E'\b')
\copy stage_admin1 FROM '/tmp/geonames/admin1CodesASCII.txt' WITH (FORMAT csv, DELIMITER E'\t', QUOTE E'\b')

-- Below the threshold, except administrative seats (PPLA*, PPLC): GeoNames often records the population of
-- a municipality on a separate record and 0 on its seat (for example Plentzia), and the GeoNames files
-- include such seats on purpose.
DELETE FROM stage_cities
WHERE coalesce(population, 0) < :min_population
  AND feature_code NOT LIKE 'PPLA%' AND feature_code <> 'PPLC';

-- A truncated download must never wipe the table.
DO $$
BEGIN
    IF (SELECT count(*) FROM stage_cities) < 10000 THEN
        RAISE EXCEPTION 'GeoNames file looks truncated: % rows', (SELECT count(*) FROM stage_cities);
    END IF;
END $$;

-- The portal's databases are created with the C locale, where lower() only changes ASCII letters and leaves Cyrillic
-- (and any non-ASCII capital) as it is: lower-case with the ICU collation so that the search finds every script.
INSERT INTO cities (geonames_id, name, ascii_name, country_code, region, lat, lon, population, search_names)
SELECT c.geonameid, c.name, c.asciiname, c.country_code, a.name, c.latitude, c.longitude, c.population,
       ',' || lower(c.name COLLATE "und-x-icu") || ',' || lower(c.asciiname COLLATE "und-x-icu") || ',' || lower(coalesce(c.alternatenames, '') COLLATE "und-x-icu") || ','
FROM stage_cities c
LEFT JOIN stage_admin1 a ON a.code = c.country_code || '.' || c.admin1_code
ON CONFLICT (geonames_id) DO UPDATE
SET name = EXCLUDED.name, ascii_name = EXCLUDED.ascii_name, country_code = EXCLUDED.country_code,
    region = EXCLUDED.region, lat = EXCLUDED.lat, lon = EXCLUDED.lon, population = EXCLUDED.population,
    search_names = EXCLUDED.search_names
WHERE (cities.name, cities.ascii_name, cities.country_code, cities.region, cities.lat, cities.lon, cities.population, cities.search_names)
    IS DISTINCT FROM
      (EXCLUDED.name, EXCLUDED.ascii_name, EXCLUDED.country_code, EXCLUDED.region, EXCLUDED.lat, EXCLUDED.lon, EXCLUDED.population, EXCLUDED.search_names);

DELETE FROM cities c WHERE NOT EXISTS (SELECT 1 FROM stage_cities s WHERE s.geonameid = c.geonames_id);

INSERT INTO datasets (name, version, loaded_at) VALUES ('cities', :'version', now())
ON CONFLICT (name) DO UPDATE SET version = EXCLUDED.version, loaded_at = EXCLUDED.loaded_at;

SELECT count(*) AS cities, count(region) AS with_region FROM cities;
