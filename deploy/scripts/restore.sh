#!/bin/sh
# Restores the production database from the Litestream replica (default) or from a local
# verified archive, verifies it, swaps it in and restarts the stack.
#
#   deploy/scripts/restore.sh --latest
#   deploy/scripts/restore.sh --timestamp 2026-12-29T02:00:00Z --dry-run
#   deploy/scripts/restore.sh --timestamp 2026-12-29T02:00:00Z --new-prefix erpkae-restored-20261229
#   deploy/scripts/restore.sh --archive /data/backups/erpkae-20261229-021500.db --new-prefix erpkae-restored-20261229
#
# What it does (production plan §5.3):
#   1. Stops `api` so nothing writes while the database is swapped.
#   2. Preserves the current database (+ -wal/-shm if present) and the Litestream state under
#      /data/evidence/ with a UTC timestamp. Evidence is never deleted by this script.
#   3. Rebuilds a candidate file: Litestream restore (latest or as of --timestamp), or copies an
#      archive after checking its .sha256 file. Archives must be inside the /data volume.
#   4. Verifies the candidate (PRAGMA integrity_check, foreign_key_check, tables, row counts) and
#      aborts without swapping if anything fails.
#   5. Swaps the candidate into /data/erpkae.db and starts the stack (docker compose up -d --wait).
#
# Why --new-prefix: Litestream tracks replication state locally. A restore to the latest state is
# the same data as the replica head, so replication can continue on the same prefix. A restore to
# an OLDER point in time (--timestamp) or an archive diverges from the replica: continuing on the
# same prefix would mix two histories. Give --new-prefix (e.g. erpkae-restored-20261229) to write a
# fresh replica lineage there; the old prefix stays untouched as evidence. Requires a different
# LITESTREAM_PATH than the current one, and rewrites that line in $ERPKAE_ETC_DIR/api.env.
#
# Optional: SMOKE_API_URL (and SMOKE_WEB_URL) run deploy/scripts/smoke.sh after the API is back.
# Exit code 0 only when the restored database is verified and the stack started.
set -eu
. "$(dirname -- "$0")/_common.sh"

usage() {
  cat <<'EOF'
Restores the production database from the Litestream replica or a local verified archive.

  restore.sh --latest
  restore.sh --timestamp <RFC3339-UTC> --dry-run
  restore.sh --timestamp <RFC3339-UTC> --new-prefix <prefix>
  restore.sh --archive /data/<file>.db --new-prefix <prefix>

  --latest            restore the newest state from the current Litestream replica (default)
  --timestamp TIME    restore the state as of TIME (UTC, e.g. 2026-12-29T02:00:00Z)
  --archive FILE      restore a backup/archive file inside the /data volume (.sha256 required)
  --new-prefix NAME   write the restored database to a new replica prefix (required with
                      --timestamp/--archive; the old replica under the current prefix is kept)
  --dry-run           print the Litestream restore plan and exit (replica modes only)
  -h, --help          show this help
EOF
}

mode=
timestamp=
archive=
new_prefix=
dry_run=0

while [ $# -gt 0 ]; do
  case "$1" in
    --latest)
      [ -z "$mode" ] || die "choose one of --latest, --timestamp, --archive"
      mode=latest
      shift
      ;;
    --timestamp)
      [ -z "$mode" ] || die "choose one of --latest, --timestamp, --archive"
      [ $# -ge 2 ] || die "--timestamp needs an RFC 3339 UTC value, e.g. 2026-12-29T02:00:00Z"
      mode=timestamp
      timestamp=$2
      shift 2
      ;;
    --archive)
      [ -z "$mode" ] || die "choose one of --latest, --timestamp, --archive"
      [ $# -ge 2 ] || die "--archive needs a file path inside the /data volume"
      mode=archive
      archive=$2
      shift 2
      ;;
    --new-prefix)
      [ $# -ge 2 ] || die "--new-prefix needs a value"
      new_prefix=$2
      shift 2
      ;;
    --dry-run)
      dry_run=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      usage >&2
      die "unknown argument: $1"
      ;;
  esac
done

require_env_files
mode=${mode:-latest}

case "$mode" in
  timestamp)
    printf '%s\n' "$timestamp" | grep -Eq '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?Z$' \
      || die "--timestamp must be RFC 3339 UTC, e.g. 2026-12-29T02:00:00Z"
    ;;
  archive)
    case "$archive" in
      /data/*) ;;
      *) die "--archive must be a path inside the /data volume, e.g. /data/backups/erpkae-20261229-021500.db" ;;
    esac
    ;;
esac

current_prefix=$(sed -n 's/^LITESTREAM_PATH=//p' "$ETC_DIR/api.env" | tail -n 1 | tr -d '\r')
current_prefix=${current_prefix:-erpkae}

if [ -n "$new_prefix" ]; then
  printf '%s\n' "$new_prefix" | grep -Eq '^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$' \
    || die "--new-prefix may contain only letters, digits, '.', '_' and '-' (max 60 characters)"
  [ "$new_prefix" != "$current_prefix" ] || die "--new-prefix must differ from the current LITESTREAM_PATH ($current_prefix)"
fi
if [ "$mode" != latest ] && [ -z "$new_prefix" ] && [ "$dry_run" = 0 ]; then
  die "restoring an older state keeps the current replica evidence intact: pass --new-prefix <new-prefix> (e.g. erpkae-restored-$(date -u +%Y%m%d)) so replication continues in a new replica lineage"
fi
if [ "$dry_run" = 1 ] && [ "$mode" = archive ]; then
  die "--dry-run applies to replica restores only"
fi

stamp=$(date -u +%Y%m%d-%H%M%S)
candidate=/data/evidence/restore-$stamp.db

if [ "$dry_run" = 1 ]; then
  echo "Dry run: showing the Litestream restore plan only (nothing is stopped or written)."
  if [ "$mode" = timestamp ]; then
    compose run --rm --no-deps ops 'exec litestream restore -dry-run -config /etc/litestream.yml -timestamp "$1" -o "$2" /data/erpkae.db' _ "$timestamp" /data/erpkae.dry-run.db
  else
    compose run --rm --no-deps ops 'exec litestream restore -dry-run -config /etc/litestream.yml -o "$1" /data/erpkae.db' _ /data/erpkae.dry-run.db
  fi
  exit 0
fi

echo "Restoring database ($mode). The API will be stopped until the restored copy is verified."
compose stop api >/dev/null 2>&1 || true

# 1. Preserve the current database and Litestream state. The API is stopped, so the copy is stable.
compose run --rm --no-deps ops 'set -eu
cd /data
mkdir -p evidence
if [ -f erpkae.db ]; then
  cp -p erpkae.db "evidence/erpkae.before-restore-$1.db"
  for ext in -wal -shm; do
    if [ -f "erpkae.db$ext" ]; then cp -p "erpkae.db$ext" "evidence/erpkae.before-restore-$1.db$ext"; fi
  done
  echo "preserved current database: /data/evidence/erpkae.before-restore-$1.db"
else
  echo "no current database file to preserve"
fi
if [ -d .erpkae.db-litestream ]; then
  mv .erpkae.db-litestream "evidence/litestream-state-$1"
  echo "preserved Litestream state: /data/evidence/litestream-state-$1"
fi' _ "$stamp"

# 2. Build the candidate.
case "$mode" in
  latest)
    compose run --rm --no-deps ops 'exec litestream restore -config /etc/litestream.yml -o "$1" /data/erpkae.db' _ "$candidate"
    ;;
  timestamp)
    compose run --rm --no-deps ops 'exec litestream restore -config /etc/litestream.yml -timestamp "$1" -o "$2" /data/erpkae.db' _ "$timestamp" "$candidate"
    ;;
  archive)
    compose run --rm --no-deps ops 'set -eu
src=$1
dst=$2
[ -f "$src" ] || { echo "archive not found: $src" >&2; exit 1; }
[ -f "$src.sha256" ] || { echo "checksum file not found: $src.sha256 (copy it next to the archive)" >&2; exit 1; }
( cd "$(dirname -- "$src")" && sha256sum -c "$(basename -- "$src").sha256" )
cp -p "$src" "$dst"' _ "$archive" "$candidate"
    ;;
esac

# 3. Verify before swapping. A failed candidate never replaces the database.
if ! compose run --rm --no-deps db-verify "$candidate"; then
  die "restored candidate FAILED verification. The API stays stopped; candidate kept at $candidate and the previous files are under /data/evidence/. Do not start the API until this is understood."
fi
echo "candidate verified: $candidate"

# 4. Swap it in. Stale WAL/SHM and the old Litestream state must not sit next to the new file.
compose run --rm --no-deps ops 'set -eu
rm -f /data/erpkae.db /data/erpkae.db-wal /data/erpkae.db-shm
rm -rf /data/.erpkae.db-litestream
mv "$1" /data/erpkae.db
ls -l /data/erpkae.db' _ "$candidate"

# 5. A diverging restore continues replication in a new replica lineage.
if [ -n "$new_prefix" ]; then
  env_file="$ETC_DIR/api.env"
  tmp_file="$ETC_DIR/api.env.restore-tmp"
  if grep -q '^LITESTREAM_PATH=' "$env_file"; then
    sed "s|^LITESTREAM_PATH=.*|LITESTREAM_PATH=$new_prefix|" "$env_file" > "$tmp_file"
  else
    { cat "$env_file"; printf '\nLITESTREAM_PATH=%s\n' "$new_prefix"; } > "$tmp_file"
  fi
  chmod 600 "$tmp_file" 2>/dev/null || true
  mv "$tmp_file" "$env_file"
  echo "LITESTREAM_PATH changed: $current_prefix -> $new_prefix (history under '$current_prefix' is kept)"
fi

# 6. Start the stack and wait for the api health check.
compose up -d --wait

echo
echo "Restore complete. Previous database: /data/evidence/erpkae.before-restore-$stamp.db"
echo "Next: run smoke tests, sign in and spot-check data, and write the incident note (docs/runbook.md)."
if [ -n "${SMOKE_API_URL:-}" ]; then
  sh "$SCRIPT_DIR/smoke.sh" "$SMOKE_API_URL" "${SMOKE_WEB_URL:-}" \
    || die "the API is running on the restored database but the smoke test FAILED; investigate before allowing writes"
fi
