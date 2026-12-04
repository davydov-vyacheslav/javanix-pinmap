#!/usr/bin/env bash
# Sourced by the scripts that download. A slow or failing network (a DNS lookup that fails for a moment, a reset
# connection) must not fail a Job on the first try: every download is retried with a growing pause, and every try has
# a connect and a total timeout, so that nothing hangs until the Job's deadline.
#
#   NET_RETRIES          tries per download (default 5)
#   NET_RETRY_DELAY      seconds before the second try, doubled each time up to 120 (default 10; 0 in tests)
#   NET_CONNECT_TIMEOUT  seconds to connect (default 15)
#   NET_MAX_TIME         seconds for one whole download (default 900)

# retry <what> <command...>: run the command until it succeeds, at most NET_RETRIES times
retry() {
  local what=$1 attempts=${NET_RETRIES:-5} delay=${NET_RETRY_DELAY:-10} n=1 status=0
  shift
  until "$@"; do
    status=$?
    if [ "$n" -ge "$attempts" ]; then
      echo "$what failed after $n tries (exit $status)" >&2
      return "$status"
    fi
    echo "$what failed (exit $status), try $n of $attempts; again in ${delay}s" >&2
    sleep "$delay"
    n=$((n + 1))
    delay=$((delay * 2))
    [ "$delay" -le 120 ] || delay=120
  done
}

# fetch <url> <output file>: one try, with timeouts (curl reports a failed lookup as exit 6)
fetch() {
  curl --fail --silent --show-error --location \
    --connect-timeout "${NET_CONNECT_TIMEOUT:-15}" --max-time "${NET_MAX_TIME:-900}" \
    --output "$2" "$1"
}

# download <url> <output file>: fetch with retries; a partial file of a failed try is removed
download() {
  retry "download of $1" fetch "$1" "$2" || { rm -f "$2"; return 1; }
}
