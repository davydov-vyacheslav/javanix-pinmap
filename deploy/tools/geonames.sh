#!/usr/bin/env bash
# Downloads GeoNames cities with region names and alternate names (for search) and synchronizes the table cities:
# new and changed rows are upserted, rows that disappeared from GeoNames are deleted, all in one
# transaction together with the dataset version (the ETag of the city index). A run with unchanged
# data does nothing. The tables cities and datasets belong to the application, whose Flyway migration creates
# them on startup; this script waits for them. It runs as a Kubernetes Job from the Helm chart.
#
#   PGHOST PGPORT PGDATABASE   connection (libpq variables); the login comes from the files in DB_LOGIN_DIR (pgpass.sh)
#   GEONAMES_WAIT_SECONDS   how long to wait for the tables to exist (default 900)
#   GEONAMES_MIN_POPULATION  smallest city to load (default 1000; GeoNames files exist for 500, 1000, 5000, 15000)
#   GEONAMES_FORCE   1 to load even if the data is unchanged
#   PGCONNECT_TIMEOUT  seconds to connect to the database (default 10)
#   NET_*            retries and timeouts of the downloads, see net.sh
#
# Data: GeoNames (https://www.geonames.org), CC BY 4.0.
set -euo pipefail

# shellcheck source=net.sh
. "$(dirname "$0")/net.sh"

# a database that does not answer must end a try quickly instead of hanging
export PGCONNECT_TIMEOUT=${PGCONNECT_TIMEOUT:-10}

base=https://download.geonames.org/export/dump
work=/tmp/geonames   # fixed, because psql \copy does not expand variables
rm -rf "$work" && mkdir -p "$work"
trap 'rm -rf "$work"' EXIT

# shellcheck source=pgpass.sh
. "$(dirname "$0")/pgpass.sh"

# The application creates the tables with its migration. On the first install this Job may start before the
# application is ready, so wait (the Job's backoff limit covers a database that is not reachable yet).
waited=0
until [ -n "$(psql -Atc "SELECT to_regclass('public.datasets')")" ] && [ -n "$(psql -Atc "SELECT to_regclass('public.cities')")" ]; do
  if [ "$waited" -ge "${GEONAMES_WAIT_SECONDS:-900}" ]; then
    echo "The tables cities and datasets do not exist after ${waited} s. Is the application running its migrations?" >&2
    exit 1
  fi
  echo "Waiting for the tables cities and datasets (the application creates them)..."
  sleep 10
  waited=$((waited + 10))
done

min_population=${GEONAMES_MIN_POPULATION:-1000}
if   [ "$min_population" -ge 15000 ]; then set=cities15000
elif [ "$min_population" -ge 5000 ];  then set=cities5000
elif [ "$min_population" -ge 1000 ];  then set=cities1000
else set=cities500
fi

download "$base/$set.zip" "$work/$set.zip"
download "$base/admin1CodesASCII.txt" "$work/admin1CodesASCII.txt"
unzip -q "$work/$set.zip" -d "$work"
mv "$work/$set.txt" "$work/cities.txt"

version=$( { cat "$work/cities.txt" "$work/admin1CodesASCII.txt"; echo "min_population=$min_population keep_seats=1 search_names=1 lower=icu"; } | sha256sum | cut -c1-16)
current=$(psql -Atc "SELECT version FROM datasets WHERE name = 'cities'")
if [ "${GEONAMES_FORCE:-0}" != 1 ] && [ "$current" = "$version" ]; then
  echo "GeoNames data is up to date (version $version)"
  exit 0
fi

echo "Loading GeoNames $set, population from $min_population, version $version (was: ${current:-none})"
psql -v ON_ERROR_STOP=1 -v version="$version" -v min_population="$min_population" -1 -f "$(dirname "$0")/geonames.sql"
