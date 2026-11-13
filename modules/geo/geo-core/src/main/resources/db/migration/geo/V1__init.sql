CREATE SCHEMA IF NOT EXISTS geo;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- GeoNames cities. The data is loaded by an ops script (psql \copy), not by the application.
CREATE TABLE geo.cities (
    geonames_id  bigint PRIMARY KEY,
    name         text NOT NULL,
    ascii_name   text NOT NULL,
    country_code char(2) NOT NULL,
    admin1       text,
    lat          double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lon          double precision NOT NULL CHECK (lon BETWEEN -180 AND 180),
    population   bigint
);

CREATE INDEX cities_name_trgm_idx ON geo.cities USING gin (lower(name) gin_trgm_ops);
