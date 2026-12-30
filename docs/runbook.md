# ERPKAE Operations Runbook

> **Updated:** 2026-12-29. This runbook covers what is in the repository today. The runtime pieces
> (API image, compose stack, Litestream → R2, restore / verify / smoke scripts) are built and were
> exercised locally with Docker against an S3-compatible endpoint; **provisioning the real VPS,
> Cloudflare R2/Tunnel/Pages and running the deploy / backup-verify workflows against them are still
> pending** (see [`production-plan.md`](./production-plan.md) and
> [`../deploy/README.md`](../deploy/README.md)).

## 1. Environments

| Environment | Web | API | Database | Notes |
| --- | --- | --- | --- | --- |
| Local dev | `http://localhost:5173` (`pnpm web`) | `http://127.0.0.1:3000` (`pnpm api`) | `apps/api/data/erpkae.db` | Demo accounts seeded automatically (`demo1234`) |
| CI | — | `bun test` + `tsc` + Docker build (no push) | Throwaway SQLite per run (`apps/api/tests/setup.ts`) | `.github/workflows/ci.yml` |
| Production *(runtime built, not provisioned yet)* | Cloudflare Pages | VPS Docker Compose behind Cloudflare Tunnel | SQLite on volume `erpkae-data` (`/data/erpkae.db`) + Litestream → R2 | See [`../deploy/README.md`](../deploy/README.md) |

Required tools: Node 26 (`.nvmrc`, current LTS "Lithium"), pnpm 12.31.0 (`packageManager` in root `package.json`), Bun 1.5.0
(`.bun-version`), Docker Engine with the Compose plugin (production runtime, and CI's image build).

## 2. Accounts

Production starts **without any account** unless you create one explicitly. The API never seeds demo
accounts when `NODE_ENV=production` (unless `SEED_DEMO=true` is set on purpose).

### First admin

Either:

- run the CLI on an empty database. On the server:

  ```bash
  /opt/erpkae/app/deploy/scripts/compose.sh run --rm --no-deps create-user owner "ชื่อผู้ดูแล" admin
  # prints a generated password once; store it in the company password manager
  ```

  Locally: `cd apps/api && bun run create-user -- owner "ชื่อผู้ดูแล" admin`.
- or set `ADMIN_USERNAME`, `ADMIN_PASSWORD` (at least 8 characters) and optionally `ADMIN_NAME` in
  `api.env` before the first start — the API creates that admin once, while the users table is empty.
  Creating the admin with `create-user` keeps the password out of the env file.

`create-user` also repairs an existing account: resets the password, re-activates it and signs the
account out everywhere. Use it when the only admin is locked out. Stop the API first when running it
against a live database.

### Day-to-day (admin, web console)

The **ผู้ใช้งาน** page (`/users`) is the normal way to manage staff:

| Task | Effect |
| --- | --- |
| เพิ่มผู้ใช้ | Creates the account with a generated 16-character starting password, shown once with a copy button. Hand it to the colleague; they change it themselves. |
| รีเซ็ตรหัสผ่าน | Sets a new password and **signs that account out of every device**. The new password is shown once. |
| ปิดใช้งาน | Signs the account out immediately; further logins get HTTP 403. The account and its history stay. |
| เปิดใช้งาน | Re-enables the account with its existing password. |

Accounts are never deleted, so the audit trail and requisition actors keep resolving. An admin cannot
deactivate their own account.

### Rules

- One account per person; no shared logins. For smoke tests create a separate limited account (role
  `office` or `engineer`) and keep its credentials in the GitHub Environment / password manager.
- Staff leaving: deactivate immediately, then review `GET /api/audit` for their recent actions.
- Passwords: minimum 8 characters (API enforced); never put real credentials in `SEED_DEMO` databases.
- Sessions: stored hashed (SHA-256) in SQLite, valid for 7 days; `POST /api/auth/password` and the
  admin reset/deactivate actions revoke them. A web session lives in the `HttpOnly; SameSite=Lax`
  cookie `erp_session` (`Secure` when `NODE_ENV=production`); no token is kept in `localStorage`.
  Non-browser clients may send `Authorization: Bearer <token>`.
- Failed-attempt throttling is in-memory, per 15 minutes: login 10 per username from one IP and 30 per
  IP; current-password guesses on `POST /api/auth/password` 5 per account. The limiter tables are
  capped (50,000 keys, expired then oldest entries evicted) so they cannot grow without bound. A
  restart clears the counters. Forwarded client-IP headers (`cf-connecting-ip`, `x-forwarded-for`)
  are trusted only when `TRUST_PROXY=true` (the compose `api` service sets it); otherwise the socket
  address is used, so a directly reachable API cannot be fed spoofed IPs.

## 3. Migrations

- Files live in `apps/api/migrations/NNN_name.sql`; `apps/api/src/migrate.ts` applies pending files in
  order, each inside a transaction, and records the checksum in `schema_migrations`.
- The API applies migrations automatically at start (`apps/api/src/db.ts`). To apply without starting
  the server: `cd apps/api && bun run db:migrate`; on the server the `migrate` one-off job does the
  same against `/data/erpkae.db` (run it with `api` stopped during a deploy, see `deploy/README.md`).
- **Never edit a migration that has run anywhere.** Startup refuses to continue if an applied file's
  checksum changed or the file is missing; add a new numbered migration instead.
- Migrations are forward-only and must stay expand-only so the previous image can run on the new
  schema during a rollback. Rename columns instead of changing their meaning (see
  `003_money_satang.sql`, which multiplied every amount by 100 and renamed the columns).
- Take a verified backup before any migration that rewrites data.

Current chain: `001_baseline` → `002_list_indexes_actors` → `003_money_satang` → `004_requisition_query_indexes`.

Money is integer **satang** (1 baht = 100 satang) everywhere in the database and the API. API fields
carry the unit in their name (`budgetSatang`, `unitPriceSatang`, `snapshotPriceSatang`,
`totalCostSatang`, `actualCostSatang`, `remainingBudgetSatang`, `itemUnitPriceSatang`). The web console
converts to baht only in inputs and display.

## 4. Backup and restore

### Production backup layers

| Layer | How | Frequency / retention |
| --- | --- | --- |
| Continuous replica | Litestream inside the `api` container → private bucket `s3://$LITESTREAM_BUCKET/$LITESTREAM_PATH` (`type: s3`, path-style, R2 endpoint) | Sync ~1 s; snapshots every 24 h, snapshot retention 30 days (`apps/api/litestream.yml`) |
| Daily archive | `erpkae-backup.timer` (19:15 UTC = 02:15 Bangkok) → `deploy/scripts/daily-backup.sh` → `apps/api/scripts/daily-backup.ts` | Local: 7 daily + 12 monthly in `/data/backups`; uploaded to `s3://$LITESTREAM_BUCKET/$BACKUP_PREFIX/` as `erpkae-YYYYMMDD-HHMMSS.db` + `.sha256` (R2 retention via bucket lifecycle rule, if configured) |
| Replica restore check | Same daily job restores the Litestream replica into a temporary file and verifies it | Every daily run |
| Monitoring | Litestream pings `LITESTREAM_HEARTBEAT_URL` every 5 minutes (when set); the daily job pings `BACKUP_PING_URL` on success and `BACKUP_PING_URL/fail` on failure | Continuous / daily |

The daily job (`daily-backup.ts`) steps: verified local backup (`VACUUM INTO`, `PRAGMA
integrity_check`, `PRAGMA foreign_key_check`, row counts, retention) → upload of `.db` and `.sha256`
with a stored-size check → restore + verify the replica → ping. It prints one JSON line per step and
exits non-zero on any failure. Archives are uploaded uncompressed `.db` files plus their checksum
(not gzipped), so they can be verified and restored directly.

On the server:

```bash
/opt/erpkae/app/deploy/scripts/compose.sh ps
systemctl list-timers erpkae-backup.timer
journalctl -u erpkae-backup.service -n 50 --no-pager      # last run output (JSON lines)
/opt/erpkae/app/deploy/scripts/daily-backup.sh            # run a backup now
/opt/erpkae/app/deploy/scripts/compose.sh run --rm --no-deps fetch-archive --list
```

The backup layers are **not** a substitute for restore drills: see §7.5 of the production plan (a
monthly restore into a temporary database and a quarterly full DR exercise are still to be scheduled).

### Local / dev commands

```bash
cd apps/api
bun run db:backup              # DATABASE_PATH or apps/api/data/erpkae.db
bun run db:backup -- --out /path/to/backups --keep-daily 7 --keep-monthly 12
bun run db:verify -- /path/to/backups/erpkae-YYYYMMDD-HHMMSS.db
```

`db:backup` writes `<backup>.sha256` and prints the backup path as the last line of output.
`db:verify` (`scripts/verify-db.ts`) opens a database read-only and reports integrity, foreign-key
violations, applied migrations and row counts of the business tables; exit code 0 only when every
check passes. Do not verify a database file while another process is writing to it with an active
WAL.

### Restore (scripted)

`deploy/scripts/restore.sh` (run as `deploy`; full options in its `--help` and `deploy/README.md` §4):

```bash
deploy/scripts/restore.sh --latest
deploy/scripts/restore.sh --timestamp 2026-12-29T02:00:00Z --new-prefix erpkae-restored-20261229 --dry-run
deploy/scripts/restore.sh --timestamp 2026-12-29T02:00:00Z --new-prefix erpkae-restored-20261229
deploy/scripts/compose.sh run --rm --no-deps fetch-archive erpkae-daily/erpkae-20261229-021500.db
deploy/scripts/restore.sh --archive /data/import/erpkae-20261229-021500.db --new-prefix erpkae-restored-20261229
```

1. It stops `api` (no writes during the swap).
2. Preserves the current `erpkae.db` (+ `-wal`/`-shm` if present) and the Litestream state directory
   under `/data/evidence/` with a UTC timestamp. Evidence is never deleted by the script.
3. Builds a candidate: latest replica state, replica state strictly before `--timestamp` (RFC 3339
   UTC; restore points are LTX-file boundaries, confirm the range with `--dry-run`), or a copy of an
   archive inside `/data` after `sha256sum -c` against its `.sha256`.
4. Verifies the candidate with `verify-db` (integrity, foreign keys, tables, row counts). If it
   fails, the API stays stopped and nothing is swapped.
5. Swaps the candidate into `/data/erpkae.db` (removing stale `-wal`/`-shm` and Litestream state),
   optionally rewrites `LITESTREAM_PATH` in `api.env` to `--new-prefix`, starts the stack
   (`compose up -d --wait`) and, if `SMOKE_API_URL` is set, runs `deploy/scripts/smoke.sh`.

`--new-prefix` is required for `--timestamp` and `--archive` restores: they diverge from the current
replica lineage, so replication continues under a new prefix and the old replica history stays
untouched as evidence. A `--latest` restore matches the replica head and continues the same lineage.
After switching the prefix, also update the GitHub repository variable `LITESTREAM_PATH` used by
`.github/workflows/backup-verify.yml` to the new prefix (the server's own daily backup reads
`api.env` and switches automatically).

List restore points and inspect a plan before restoring:

```bash
deploy/scripts/compose.sh run --rm --no-deps ops \
  'litestream ltx -config /etc/litestream.yml -level all /data/erpkae.db'
deploy/scripts/restore.sh --timestamp 2026-12-29T02:00:00Z --new-prefix erpkae-restored-20261229 --dry-run
```

Verify any database file on the host or in the volume:

```bash
deploy/scripts/db-verify.sh /data/backups/erpkae-20261229-021500.db
deploy/scripts/db-verify.sh /var/backups/erpkae/erpkae-20261229-021500.db   # bind-mounted read-only
```

### After a restore

1. Run `deploy/scripts/smoke.sh https://api.<domain> https://app.<domain>` (with `SMOKE_USERNAME` /
   `SMOKE_PASSWORD` for the login/logout checks) and confirm `/health` shows `demo:false` and the
   expected commit.
2. Sign in as admin and spot-check a recent requisition, the budget page and `GET /api/audit`;
   compare row counts printed by `verify-db` with the expected state.
3. Record an incident note (template in §10): cause, data-loss window, restore point used, new
   replica prefix if any, follow-up actions. Keep `/data/evidence/` until the incident is closed.
4. For an accidental row deletion discovered within 30 days, prefer restoring to a side database and
   merging back only the lost rows rather than replacing newer production data.

### Full VPS loss (disaster recovery)

Provision a fresh host as in `deploy/README.md` §1–2 with the same `/opt/erpkae/etc/.env` (same
`TUNNEL_TOKEN`) and `api.env` (same R2 token and current `LITESTREAM_PATH`), make sure the old host is
offline, and run `deploy/scripts/compose.sh up -d --wait`. On the empty volume Litestream restores
the latest replica from R2 before the API opens the database; DNS stays unchanged because it points
to the tunnel. Then verify with smoke tests and a login. RTO target: under 1 hour; RPO: under 1 minute.

## 5. Health, logs and alerts

- `GET /health` (public) returns `{ ok, service, version, commit, demo }`. In production `demo` must be
  `false`. `commit` comes from the `APP_COMMIT` build argument.
- If `demo` is `true` on a deployment holding real data, stop and find out why before entering more
  data: either `SEED_DEMO=true` was set or a demo database was copied. A clean start is a new empty
  database file with `NODE_ENV=production` and an admin created via `create-user` (or `ADMIN_*`).
- Each request (except `/health`) logs one JSON line to stdout: `requestId`, `method`, `path`,
  `status`, `ms`. Unexpected errors log `message`/`stack` server-side only; the client receives
  `{ message, requestId }` and nothing else. Ask the user for the request id to find the log line.
  View logs with `deploy/scripts/compose.sh logs -f api` or `docker logs <api container>`.
- Responses carry `x-request-id`, `x-content-type-options: nosniff`, `x-frame-options: DENY`,
  `referrer-policy: no-referrer`, `permissions-policy`, `content-security-policy: default-src 'none';
  frame-ancestors 'none'`, `Cache-Control: no-store` on `/api/*`, and `strict-transport-security` when
  `NODE_ENV=production`. CORS and state-changing `Origin` checks allow only `WEB_ORIGIN`. Request
  bodies are capped at 64 KiB (JSON 413 above that; Bun's `maxRequestBodySize` covers chunked bodies).
- Web console (Cloudflare Pages): `apps/web/vite.config.ts` generates `_headers` at build time with a
  Content-Security-Policy; `script-src 'self'` (the theme bootstrap is the same-origin
  `/theme-init.js`, no inline scripts), `font-src 'self'` (self-hosted LINE Seed Sans TH), and
  `connect-src 'self' <API origin>` derived from `VITE_API_BASE_URL`. `smoke.sh` checks the CSP header
  on the deployed web origin.
- Container: healthcheck `GET /health` every 30 s (must return `ok: true`), json-file logs 10 MB × 3,
  memory limits (api 512 MB, cloudflared 128 MB), `no-new-privileges`, api/jobs/cloudflared drop all
  capabilities, no published ports; only `cloudflared` reaches `api:3000` through the tunnel.
- Alerts to configure with the providers (`deploy/README.md` §1): external uptime checks on
  `https://api.<domain>/health` and `https://app.<domain>/`; a dead-man's-switch ping URL in
  `LITESTREAM_HEARTBEAT_URL` (Litestream pings every 5 minutes); a daily-backup ping URL in
  `BACKUP_PING_URL` (daily job pings on success and `<url>/fail` on failure). With R2 down the API
  keeps serving from the local database; fix credentials/network and confirm replication catches up.
- Restore drill: `.github/workflows/backup-verify.yml` is **manual-only for now** (`gh workflow run
  backup-verify.yml`); the weekly Monday 03:30 UTC schedule is commented out in the workflow until
  R2 backups exist. It restores the latest replica and newest daily archive from the bucket, verifies
  both, boots the API on the restored copy and smokes it. Uncomment the schedule once provisioning is
  complete.

## 6. Configuration

| Variable | Production value | Where | Notes |
| --- | --- | --- | --- |
| `API_IMAGE` | `ghcr.io/project-computer/erpkae-api:sha-<short>` | `/opt/erpkae/etc/.env` | Immutable tag; rollback = previous tag |
| `TUNNEL_TOKEN` | Cloudflare tunnel token | `/opt/erpkae/etc/.env` | cloudflared only; not passed to the API |
| `NODE_ENV` | `production` | compose (`api` + jobs) | Disables demo seeding; `Secure` cookie; HSTS |
| `PORT` / `HOST` | `3000` / `0.0.0.0` | compose (`api`) | Internal network only; never publish the port |
| `TRUST_PROXY` | `true` | compose (`api`) | Trust `cf-connecting-ip` / `x-forwarded-for` for rate limits only on the internal container behind `cloudflared`; leave unset for direct/dev runs |
| `DATABASE_PATH` | `/data/erpkae.db` | compose (`api` + jobs) | Persistent volume, never in the image layer |
| `WEB_ORIGIN` | `https://<web host>` | `api.env` | Comma-separated allowlist for CORS and the Origin check |
| `LITESTREAM_BUCKET`, `LITESTREAM_ENDPOINT`, `LITESTREAM_REGION`, `LITESTREAM_ACCESS_KEY_ID`, `LITESTREAM_SECRET_ACCESS_KEY` | R2 bucket + scoped token | `api.env` | Object Read & Write on the bucket only |
| `LITESTREAM_PATH` | `erpkae` (then a new prefix after a PITR/archive restore) | `api.env` | Prefix of the continuous replica inside the bucket |
| `BACKUP_PREFIX` | `erpkae-daily` | `api.env` | Prefix of the daily `.db` + `.sha256` archives |
| `LITESTREAM_HEARTBEAT_URL` | healthchecks.io-style URL or empty | `api.env` | Pinged every 5 minutes while the api container runs |
| `BACKUP_PING_URL` | healthchecks.io-style URL or empty | `api.env` | Pinged by `daily-backup` (fail → `<url>/fail`) |
| `SEED_DEMO` | unset or `false` | `api.env` | `true` seeds demo accounts (`demo1234`) and sample data — demos/previews only |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_NAME` | optional | `api.env` | First admin only while the users table is empty; prefer `create-user` |
| `APP_COMMIT` | image commit sha | Docker build arg | Shown by `/health` |
| `VITE_API_BASE_URL` | `https://api.<domain>/api` | Cloudflare Pages build env | Public build-time variable, not a secret |

Secrets live only in GitHub Environments, `/opt/erpkae/etc/*.env` (mode `0600`), and the company
password manager — never in git or the frontend. Templates: `deploy/.env.example`,
`deploy/api.env.example`. `deploy/.env` and `deploy/api.env` are git-ignored.

## 7. CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`:

- **API** - `pnpm install --frozen-lockfile`, `pnpm audit --audit-level high` (fails on high/critical
  advisories), `pnpm --filter @erpkae/api typecheck`, `pnpm --filter @erpkae/api test` (Bun, throwaway
  SQLite).
- **Web** - install, `pnpm design:check`, `pnpm run lint` (oxlint, warnings are errors),
  `pnpm run knip` (unused files/dependencies), `pnpm typecheck`, `pnpm --filter @erpkae/web build`.
- **Image** - `docker/build-push-action` builds `apps/api/Dockerfile` with `APP_COMMIT` (no push).

All GitHub Actions are pinned to full commit SHAs (with the release tag in a comment), checkouts use
`persist-credentials: false`, and workflow permissions are least-privilege per job. Dependabot
(`.github/dependabot.yml`) sends grouped weekly update PRs for npm/pnpm, GitHub Actions and Docker
images with a 7-day cooldown. Repository security features enabled: Dependabot alerts + security
updates, secret scanning and push protection.

Supply-chain guardrails in `pnpm-workspace.yaml`: `minimumReleaseAge: 10080` (new releases must be 7
days old; strict, so resolution fails rather than silently falling back), `trustPolicy: no-downgrade`
(no loss of publish trust/provenance) and `blockExoticSubdeps: true` (transitive deps only from
trusted registries). `.npmrc` mirrors `min-release-age=7` for npm-compatible tools. Versions resolved
on 2026-12-29 that are younger than the cutoff are pinned in `minimumReleaseAgeExclude` (exact
versions or versioned binding globs) and should be removed once they age out. Run Semgrep locally on
demand (not a required CI check because rule-pack downloads are slow):

```bash
docker run --rm -v "$PWD:/src" -w /src semgrep/semgrep semgrep scan \
  --config p/typescript --config p/react --config p/nodejs \
  --config p/owasp-top-ten --config p/secrets --metrics=off
```

Locally: `pnpm --filter @erpkae/api test`, `pnpm typecheck`, `pnpm design:check`, `pnpm run lint`,
`pnpm run knip`, `pnpm --filter @erpkae/web build`, and
`docker build -f apps/api/Dockerfile -t erpkae-api:local .`.

Two more workflows are in the repository but have not run against real providers yet:

- **`.github/workflows/deploy-api.yml`** - **manual `workflow_dispatch` from `main` only for now**
  (the push trigger is commented out until a VPS exists): builds and pushes
  `ghcr.io/<owner>/erpkae-api:sha-<short>`, then on the VPS pulls the new image, stops `api`, runs
  `migrate`, starts the stack and waits for health (`release.sh deploy`), runs the public `smoke.sh`
  with the dedicated smoke account and Origin, and rolls back to the previous image
  (`release.sh rollback`) plus re-smokes when the smoke test fails.
- **`.github/workflows/backup-verify.yml`** - **manual `workflow_dispatch` only for now** (weekly
  schedule commented out until R2 backups exist): restores the latest Litestream replica from the
  bucket and verifies it, boots the API on the restored copy with `NODE_ENV=production` and runs the
  unauthenticated smoke checks, then downloads the newest daily archive, checks its `.sha256` and
  that it is no more than 36 hours old, and verifies it.

Required GitHub environment variables/secrets (`production`) and repository variables/secrets (for
the restore drill) are listed in [`../deploy/README.md`](../deploy/README.md) §5.

Branch protection on `main` is enabled: pull requests are required, the three `ci.yml` checks must
pass on an up-to-date branch, force pushes and deletions are blocked, and the rule applies to
admins too.

## 8. Deploy

Runtime and automation are in the repository and documented in
[`../deploy/README.md`](../deploy/README.md): image build, compose stack (`api` + `cloudflared`),
first admin, daily backup timer, `release.sh` deploy/rollback, smoke test, restore procedures, and
the two workflows above. `release.sh` was exercised locally against the compose stack (deploy,
rollback, automatic restore after a failed migration, pull failure leaves the API untouched).

Still pending (needs the §13 decisions and provider accounts):

- provisioning the VPS, Cloudflare R2 bucket, Tunnel and Pages project, and setting the GitHub
  environment variables/secrets;
- a first real run of `deploy-api.yml` and `backup-verify.yml` against those providers (and systemd
  timer verification on the VPS).

Before going live, complete the open decisions in `production-plan.md` §13: domain, VPS provider and
region, alert channel, data retention.

## 9. Incident quick reference

| Symptom | First check | Action |
| --- | --- | --- |
| `/health` shows `demo: true` on real data | `SEED_DEMO`, how the DB was created | Stop writes; recreate from a clean database or a pre-demo backup; admin via `create-user` |
| Login returns 429 | In-memory limiter (10/user, 30/IP per 15 min; 5 wrong current passwords per account) | Wait for the window, or restart the API to clear counters |
| Admin locked out | — | `create-user -- <username> "<name>" admin` (server: `compose.sh run --rm --no-deps create-user ...` with `api` stopped) |
| Suspected password leak | `GET /api/audit` | Users → รีเซ็ตรหัสผ่าน (signs out all devices) or ปิดใช้งาน |
| 5xx response | `requestId` in the response and in the API logs | Read the stack line for that id; fix forward or roll back the image |
| API container restarting on a fresh volume | `compose.sh logs api` — `restore failed` / S3 errors | An empty volume tries to restore from R2 before starting; fix R2 credentials/endpoint or network. Do not let it start empty on a database that should have data |
| R2 / backup failure | `daily-backup.sh` output, `journalctl -u erpkae-backup.service` | API keeps serving locally; fix credentials/network, run `daily-backup.sh`, confirm the archive and replica verify |
| Bad API release | `compose.sh ps`, smoke output | Put the previous `API_IMAGE` tag in `/opt/erpkae/etc/.env`, `compose.sh up -d --wait`; schema changes must be expand-only |
| Bad data / corrupted file | `db-verify.sh`, `restore.sh --dry-run` | Restore via `deploy/scripts/restore.sh` (see §4); keep `/data/evidence`; never `down -v` |
| Restored candidate failed verification | Script output; candidate at `/data/evidence/restore-<stamp>.db` | API is already stopped. Do not start it on the failed candidate; investigate, choose another timestamp/archive, or restore `--latest` |
| API refuses to start after a migration was edited | `Migration ... was changed after it was applied` | Restore the original migration file; make the change in a new numbered migration |

## 10. Incident / restore note template

```text
Date (UTC):
Detected by / how:
Cause:
Data-loss window (from – to):
Restore source: --latest | --timestamp <t> | --archive <key> | fresh-volume auto-restore
New replica prefix (if any):
Verification: verify-db result (row counts), smoke result, spot-checked records
Evidence kept at: /data/evidence/...
Follow-up actions / owner:
```
