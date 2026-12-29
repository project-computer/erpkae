#!/bin/sh
# Daily off-site backup + replica restore check, in a one-off container.
#
#   deploy/scripts/daily-backup.sh
#
# The container runs apps/api/scripts/daily-backup.ts:
#   1. verified local backup (VACUUM INTO, integrity/foreign-key/row-count checks, retention)
#   2. upload of the .db + .sha256 archive to the private bucket under BACKUP_PREFIX
#   3. restore of the Litestream replica into a temporary file and full verification
#   4. ping of BACKUP_PING_URL on success (BACKUP_PING_URL/fail on failure)
# Exits non-zero on any failure. Scheduled by deploy/systemd/erpkae-backup.timer.
set -eu
. "$(dirname -- "$0")/_common.sh"
require_env_files

# `docker compose run` starts linked dependencies, but this service has none; --no-deps keeps it so.
compose run --rm --no-deps daily-backup "$@"
