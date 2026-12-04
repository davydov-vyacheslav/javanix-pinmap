#!/usr/bin/env bash
# Sourced by the scripts that talk to PostgreSQL. Builds a PGPASSFILE from the mounted Secret files, so that no
# password is an environment variable (the portal rule: secrets are files).
#
#   DB_LOGIN_DIR   directory with the files "username" and "password" (default /secrets/db)
#   PGHOST PGPORT PGDATABASE   connection (libpq variables, set by the chart)
# Outside the cluster, PGUSER and PGPASSWORD (or an own PGPASSFILE) work as usual and this file does nothing.
dir=${DB_LOGIN_DIR:-/secrets/db}
if [ -r "$dir/username" ] && [ -r "$dir/password" ]; then
  PGUSER=$(cat "$dir/username")
  export PGUSER
  PGPASSFILE=$(mktemp)
  export PGPASSFILE
  umask 077
  # .pgpass format host:port:database:user:password; ':' and '\' in a field are escaped with '\'
  esc() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/:/\\:/g'; }
  printf '*:*:*:%s:%s\n' "$(esc "$PGUSER")" "$(esc "$(cat "$dir/password")")" > "$PGPASSFILE"
  chmod 600 "$PGPASSFILE"
fi
