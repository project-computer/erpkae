#!/bin/sh
# Post-deploy smoke test for the production API and (optionally) the web console.
#
#   SMOKE_USERNAME=smoke SMOKE_PASSWORD=... deploy/scripts/smoke.sh https://api.example.com https://app.example.com
#
# Environment:
#   SMOKE_USERNAME / SMOKE_PASSWORD  optional dedicated limited account. When both are set the
#                                    script also signs in, reads /api/projects and signs out.
#   SMOKE_ORIGIN                     optional Origin header for sign-in/sign-out, e.g.
#                                    https://app.example.com, to exercise the WEB_ORIGIN allowlist.
#   SMOKE_ALLOW_DEMO=1               permit `"demo":true` from /health (staging/demo only).
#   EXPECTED_COMMIT                  optional full git SHA; /health.commit must match it.
#
# Checks: /health is ok and not a demo database, security headers are present, /api/auth/me is 401
# without a session, /api/* responses are no-store, the cookie session works, the optional web
# origin serves HTML with the Pages security headers. Needs curl. Never prints passwords or tokens.
# Exits non-zero on the first failed check.
set -eu
umask 077

api=${1:-}
web=${2:-}
[ -n "$api" ] || { echo "usage: smoke.sh <api-base-url> [web-url]" >&2; exit 2; }
api=${api%/}
web=${web%/}
command -v curl >/dev/null 2>&1 || { echo "error: curl is required" >&2; exit 2; }

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
headers=$tmp/headers
body=$tmp/body
cookies=$tmp/cookies

pass() { printf 'ok    %s\n' "$*"; }
fail() { printf 'FAIL  %s\n' "$*" >&2; exit 1; }

# fetch <curl args...>: request into $headers / $body, print the HTTP status code.
fetch() {
  rm -f "$headers" "$body"
  curl -sS --max-time 20 -D "$headers" -o "$body" -w '%{http_code}' "$@" || return 1
}

# expect_header <name> <extended-regex> <description>; $headers must be from the last fetch.
expect_header() {
  grep -Eqi "^$1:[[:space:]]*.*$2" "$headers" || fail "header $1 $3 (got: $(grep -i "^$1:" "$headers" | tr -d '\r' | head -n 1))"
}

has_body() { grep -Eqi "$1" "$body"; }
# body_matches <extended-regex> <description>
body_matches() {
  has_body "$1" || fail "$2"
}

json_escape() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

is_https=0
case "$api" in https://*) is_https=1 ;; esac

# --- API: health ---------------------------------------------------------------------------
code=$(fetch "$api/health") || fail "GET $api/health did not respond"
[ "$code" = 200 ] || fail "GET /health returned HTTP $code (body: $(head -c 300 "$body"))"
body_matches '"ok"[[:space:]]*:[[:space:]]*true' "/health did not report ok:true (body: $(cat "$body"))"
if has_body '"demo"[[:space:]]*:[[:space:]]*true'; then
  [ "${SMOKE_ALLOW_DEMO:-}" = "1" ] || fail "/health reports demo:true: this is a demo database (set SMOKE_ALLOW_DEMO=1 only outside production)"
fi
if [ -n "${EXPECTED_COMMIT:-}" ]; then
  body_matches "\"commit\"[[:space:]]*:[[:space:]]*\"${EXPECTED_COMMIT}\"" "/health commit does not match expected ${EXPECTED_COMMIT} (body: $(cat "$body"))"
fi
pass "GET /health -> 200 ok (demo not enabled)"

expect_header x-content-type-options 'nosniff' "missing from /health"
expect_header x-frame-options 'DENY' "missing from /health"
expect_header referrer-policy 'no-referrer' "missing from /health"
expect_header permissions-policy '.' "missing from /health"
expect_header x-request-id '.' "missing from /health"
if [ "$is_https" = 1 ]; then
  expect_header strict-transport-security 'max-age=[0-9]+' "missing from /health (HSTS needs NODE_ENV=production behind HTTPS)"
fi
pass "API security headers present"

# --- API: unauthenticated access -----------------------------------------------------------
code=$(fetch "$api/api/auth/me") || fail "GET $api/api/auth/me did not respond"
[ "$code" = 401 ] || fail "GET /api/auth/me without a session returned HTTP $code (expected 401)"
expect_header cache-control 'no-store' "missing on /api/auth/me"
pass "GET /api/auth/me without a session -> 401, no-store"

# --- API: cookie session (optional) --------------------------------------------------------
if [ -n "${SMOKE_USERNAME:-}" ] && [ -n "${SMOKE_PASSWORD:-}" ]; then
  payload=$tmp/login.json
  printf '{"username":"%s","password":"%s"}' "$(json_escape "$SMOKE_USERNAME")" "$(json_escape "$SMOKE_PASSWORD")" > "$payload"
  rm -f "$cookies"
  if [ -n "${SMOKE_ORIGIN:-}" ]; then
    code=$(fetch "$api/api/auth/login" -c "$cookies" -H 'Content-Type: application/json' -H "Origin: $SMOKE_ORIGIN" --data-binary @"$payload") \
      || fail "POST $api/api/auth/login did not respond"
  else
    code=$(fetch "$api/api/auth/login" -c "$cookies" -H 'Content-Type: application/json' --data-binary @"$payload") \
      || fail "POST $api/api/auth/login did not respond"
  fi
  [ "$code" = 200 ] || fail "POST /api/auth/login returned HTTP $code (check SMOKE_USERNAME/SMOKE_PASSWORD and SMOKE_ORIGIN)"
  expect_header set-cookie 'erp_session=' "missing from login response"
  expect_header set-cookie 'HttpOnly' "missing from session cookie"
  expect_header set-cookie 'SameSite=Lax' "missing from session cookie"
  if [ "$is_https" = 1 ]; then
    expect_header set-cookie 'Secure' "missing from session cookie"
  fi
  body_matches '"user"' "/login response has no user"
  if grep -qi 'token' "$body"; then fail "/login response exposes a token field"; fi
  pass "POST /api/auth/login -> 200 with HttpOnly cookie session"

  code=$(fetch "$api/api/projects" -b "$cookies") || fail "GET $api/api/projects did not respond"
  [ "$code" = 200 ] || fail "GET /api/projects with a session returned HTTP $code"
  expect_header cache-control 'no-store' "missing on /api/projects"
  pass "GET /api/projects with a session -> 200, no-store"

  if [ -n "${SMOKE_ORIGIN:-}" ]; then
    code=$(fetch "$api/api/auth/logout" -b "$cookies" -c "$cookies" -X POST -H "Origin: $SMOKE_ORIGIN") \
      || fail "POST $api/api/auth/logout did not respond"
  else
    code=$(fetch "$api/api/auth/logout" -b "$cookies" -c "$cookies" -X POST) \
      || fail "POST $api/api/auth/logout did not respond"
  fi
  [ "$code" = 200 ] || fail "POST /api/auth/logout returned HTTP $code"
  code=$(fetch "$api/api/auth/me" -b "$cookies") || fail "GET $api/api/auth/me did not respond"
  [ "$code" = 401 ] || fail "session still accepted after logout (HTTP $code)"
  pass "POST /api/auth/logout -> session revoked"
else
  echo "skip  login/logout checks (set SMOKE_USERNAME and SMOKE_PASSWORD)"
fi

# --- Web console (optional) ----------------------------------------------------------------
if [ -n "$web" ]; then
  code=$(fetch "$web/") || fail "GET $web/ did not respond"
  [ "$code" = 200 ] || fail "GET $web/ returned HTTP $code"
  body_matches '<div id="root"' "$web/ does not look like the web console (no #root mount)"
  expect_header x-content-type-options 'nosniff' "missing from web"
  expect_header x-frame-options 'DENY' "missing from web"
  expect_header referrer-policy '.' "missing from web"
  expect_header permissions-policy '.' "missing from web"
  expect_header content-security-policy "default-src 'self'" "missing from web"
  expect_header content-security-policy "frame-ancestors 'none'" "missing from web"
  case "$web" in
    https://*) expect_header strict-transport-security 'max-age=[0-9]+' "missing from web" ;;
  esac
  pass "GET $web/ -> 200 HTML with Pages security headers"
fi

echo "smoke test passed"
