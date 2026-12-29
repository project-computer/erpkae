#!/bin/sh
# Deploys an immutable API image tag on the VPS, or rolls back to the previous one.
#
#   deploy/scripts/release.sh deploy <image>   # pull, stop api, migrate, start, wait for health
#   deploy/scripts/release.sh rollback         # put the previous API image back and start it
#
# `deploy` records the current API_IMAGE in $ERPKAE_ETC_DIR/.previous_api_image before changing
# .env. If the pull fails the running api is left untouched. If migrations or startup/health fail,
# the previous image is restored and started automatically. After a successful deploy the deploy
# workflow runs the public smoke test and calls `rollback` if it fails.
#
# Migrations must stay expand-only so the previous image can run on the newer schema.
set -eu
. "$(dirname -- "$0")/_common.sh"
require_env_files

ENV_FILE="$ETC_DIR/.env"
PREV_FILE="$ETC_DIR/.previous_api_image"

read_image() { sed -n 's/^API_IMAGE=//p' "$ENV_FILE" | tail -n 1 | tr -d '\r'; }

# write_image <image>: atomically replace the API_IMAGE line in .env.
write_image() {
  new_image=$1
  tmp="$ETC_DIR/.env.release-tmp"
  if grep -q '^API_IMAGE=' "$ENV_FILE"; then
    sed "s|^API_IMAGE=.*|API_IMAGE=$new_image|" "$ENV_FILE" > "$tmp"
  else
    { cat "$ENV_FILE"; printf 'API_IMAGE=%s\n' "$new_image"; } > "$tmp"
  fi
  chmod 600 "$tmp" 2>/dev/null || true
  mv "$tmp" "$ENV_FILE"
}

valid_image() {
  printf '%s\n' "$1" | grep -Eq '^ghcr\.io/[a-z0-9._/-]+:sha-[0-9a-f]{7,40}$'
}

# restore_image <image>: switch .env back and bring the stack up healthy with that image.
restore_image() {
  prev=$1
  write_image "$prev"
  if ! compose pull api >/dev/null 2>&1; then
    echo "ERROR: previous image $prev is not available; the api container is left stopped." >&2
    return 1
  fi
  if ! compose up -d --wait; then
    echo "ERROR: starting previous image $prev failed; manual intervention required." >&2
    return 1
  fi
  echo "Restored $prev (compose up -d --wait succeeded)."
}

case "${1:-}" in
  deploy)
    [ $# -eq 2 ] || die "usage: release.sh deploy <image>"
    image=$2
    valid_image "$image" || die "image must look like ghcr.io/<owner>/erpkae-api:sha-<7-40 hex>: $image"
    prev=$(read_image)
    [ -n "$prev" ] || die "API_IMAGE is not set in $ENV_FILE"

    printf '%s\n' "$prev" > "$PREV_FILE"
    chmod 600 "$PREV_FILE" 2>/dev/null || true
    echo "Deploying $image (current image: $prev)"

    write_image "$image"
    if ! compose pull api; then
      write_image "$prev"
      die "pulling $image failed; api left running on $prev"
    fi

    compose stop api >/dev/null 2>&1 || true
    if ! compose run --rm --no-deps migrate; then
      echo "ERROR: migrations failed with $image; restoring the previous image." >&2
      restore_image "$prev" || true
      exit 1
    fi
    if ! compose up -d --wait; then
      echo "ERROR: $image did not become healthy; restoring the previous image." >&2
      restore_image "$prev" || true
      exit 1
    fi
    echo "Deployed $image (api healthy). Previous: $prev. Run 'release.sh rollback' if the smoke test fails."
    ;;

  rollback)
    [ $# -eq 1 ] || die "usage: release.sh rollback"
    [ -f "$PREV_FILE" ] || die "no previous image recorded in $PREV_FILE"
    prev=$(tr -d '\r' < "$PREV_FILE")
    current=$(read_image)
    valid_image "$prev" || die "recorded previous image is not valid: $prev"
    if [ "$prev" = "$current" ]; then
      echo "Current image is already $current; nothing to roll back."
      exit 0
    fi
    echo "Rolling back: $current -> $prev"
    compose stop api >/dev/null 2>&1 || true
    restore_image "$prev" || exit 1
    ;;

  *)
    die "usage: release.sh deploy <image> | rollback"
    ;;
esac
