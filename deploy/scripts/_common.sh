# Shared helpers for the deploy scripts (sourced, not executed directly).
# shellcheck shell=sh

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
DEPLOY_DIR=$(dirname -- "$SCRIPT_DIR")
# On the VPS: /opt/erpkae/app/deploy (this repo) + /opt/erpkae/etc (.env, api.env).
# Override ERPKAE_ETC_DIR for a different layout or for local testing.
ETC_DIR=${ERPKAE_ETC_DIR:-/opt/erpkae/etc}

die() {
  printf 'error: %s\n' "$*" >&2
  exit 1
}

# compose <args...>: docker compose against the production project in $ETC_DIR.
compose() {
  docker compose \
    --project-directory "$ETC_DIR" \
    -f "$DEPLOY_DIR/compose.yaml" \
    --env-file "$ETC_DIR/.env" \
    "$@"
}

require_env_files() {
  [ -f "$ETC_DIR/.env" ] || die "missing $ETC_DIR/.env (copy deploy/.env.example there and chmod 600)"
  [ -f "$ETC_DIR/api.env" ] || die "missing $ETC_DIR/api.env (copy deploy/api.env.example there and chmod 600)"
}
