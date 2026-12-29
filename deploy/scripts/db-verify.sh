#!/bin/sh
# Verifies a SQLite database file: integrity_check, foreign_key_check, schema migrations and
# row counts of every business table. Exit code 0 only when all checks pass.
#
#   deploy/scripts/db-verify.sh /data/backups/erpkae-20261229-021500.db   (inside the data volume)
#   deploy/scripts/db-verify.sh /var/backups/erpkae/erpkae-20261229.db    (file on the host)
#
# An in-volume path is checked where it is. A host file is bind-mounted read-only at /verify.
# Stop the API before verifying a live database file: a -wal file must be read with its database.
set -eu
. "$(dirname -- "$0")/_common.sh"
require_env_files

[ $# -eq 1 ] || die "usage: db-verify.sh <db-file>"
target=$1

case "$target" in
  /data/*)
    compose run --rm --no-deps db-verify "$target"
    ;;
  *)
    [ -f "$target" ] || die "file not found: $target"
    dir=$(CDPATH= cd -- "$(dirname -- "$target")" && pwd)
    base=$(basename -- "$target")
    compose run --rm --no-deps -v "$dir:/verify:ro" db-verify "/verify/$base"
    ;;
esac
