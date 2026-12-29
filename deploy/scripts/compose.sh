#!/bin/sh
# Runs docker compose against the production project in $ERPKAE_ETC_DIR (default /opt/erpkae/etc).
#
#   deploy/scripts/compose.sh ps
#   deploy/scripts/compose.sh logs -f api
#   deploy/scripts/compose.sh up -d --wait
#   deploy/scripts/compose.sh run --rm --no-deps create-user owner "ชื่อผู้ดูแล" admin
#   deploy/scripts/compose.sh run --rm --no-deps ops 'ls -la /data'
set -eu
. "$(dirname -- "$0")/_common.sh"
require_env_files
exec docker compose \
  --project-directory "$ETC_DIR" \
  -f "$DEPLOY_DIR/compose.yaml" \
  --env-file "$ETC_DIR/.env" \
  "$@"
