#!/bin/sh
# Starts the API under Litestream. Litestream is the supervisor: it replicates /data/erpkae.db
# to object storage and runs `bun src/index.ts` as its child, forwarding signals for a clean
# shutdown. If the database file is missing (a fresh volume), `restore-if-db-not-exists` in
# litestream.yml restores the latest replica first; on a brand-new deployment with no replica it
# proceeds normally and the API creates the database.
set -eu

export DATABASE_PATH="${DATABASE_PATH:-/data/erpkae.db}"
export LITESTREAM_CONFIG="${LITESTREAM_CONFIG:-/etc/litestream.yml}"

mkdir -p "$(dirname "$DATABASE_PATH")"

exec litestream replicate -config "$LITESTREAM_CONFIG" -exec "bun src/index.ts"
