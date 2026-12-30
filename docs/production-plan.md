# Production Plan (Draft)

> **Status:** Draft for review. This document describes the target production setup and the work required to get there. Items marked "target" or "to add" do not exist in the repository yet.
>
> **Date:** 2026-12-25
> **Scope:** web console (`apps/web`), API (`apps/api`), and database. The Expo app (`apps/mobile`) is still a local-data demo and is out of scope for the first production launch.
>
> **Update 2026-12-29 — Phase 1 (app hardening) and Phase 2 (runtime & durability) are implemented** on branch `feat/production-hardening` (PR #1):
>
> - **Phase 1 done:** demo seeding only with explicit `SEED_DEMO=true`, first-admin bootstrap and `create-user`; versioned migrations (`001_baseline`, `002_list_indexes_actors`, `003_money_satang`, `004_requisition_query_indexes`) with checksum guard and `db:migrate`; HttpOnly cookie sessions, `WEB_ORIGIN` CORS allowlist, Origin check on writes, login throttling, JSON request logs with request ids, hidden 500 details, `no-store` and security headers; over-budget guard that counts open requisitions; actor fields and append-only audit log; admin account API and web "ผู้ใช้งาน" page; money as integer satang end to end; verified `db:backup` with retention; `apps/web/public/_redirects` and `_headers`; CI workflow; toolchain pins; `docs/runbook.md`.
> - **Phase 2 done:** `apps/api/Dockerfile` (Bun 1.4.1 + Litestream 0.5.21, non-root), entrypoint and `litestream.yml` (R2/S3 replica, restore-if-db-not-exists, 30-day snapshot retention, optional heartbeat); `deploy/compose.yaml` (api + cloudflared + one-off jobs); `deploy/scripts/{compose,release,daily-backup,db-verify,restore,smoke}.sh`; `verify-db.ts`, `daily-backup.ts`, `fetch-archive.ts`; systemd backup timer; `deploy/README.md`; CI image build. Exercised locally with Docker against an S3-compatible endpoint: fresh start without demo users, first admin, restart persistence, graceful stop, S3 replication, volume-wipe restore, daily archive + replica verification, `--latest` / `--timestamp` PITR / `--archive` restores (new-prefix lineage, evidence preserved, failed checksum aborts), smoke checks, and `release.sh` deploy / rollback / failed-migration auto-restore.
> - **Phase 3/4 in the repository:** `.github/workflows/deploy-api.yml` (GHCR build/push, SSH deploy, public smoke, rollback) and `.github/workflows/backup-verify.yml` (restore drill) are written and pass actionlint, but have not run against real GHCR/VPS/R2/Tunnel/Pages yet; both are **manual `workflow_dispatch` only** for now (automatic push trigger / weekly schedule are commented out until the VPS and R2 are provisioned). Branch protection on `main` is enabled (pull request + the three CI checks on an up-to-date branch, enforced for admins).
> - **Security hardening (2026-12-29):** dependency audit clean (pnpm 12.31.0, node-forge 1.6.0 override, latest compatible deps); web CSP generated into `_headers` at build time from `VITE_API_BASE_URL` with the theme bootstrap moved to same-origin `/theme-init.js`; 64 KiB request body cap, bounded rate-limit tables (`TRUST_PROXY` gated forwarded IPs), 5-attempt current-password throttle, money-overflow/stock-cap guards, API CSP/no-store headers; workflow actions pinned to SHAs with least-privilege permissions and `persist-credentials: false`; Dependabot config with 7-day cooldown, secret scanning/push protection and Dependabot alerts enabled; pnpm supply-chain policies (minimumReleaseAge 7 days, trustPolicy no-downgrade, blockExoticSubdeps), npm min-release-age; Semgrep scan with findings fixed; oxlint + knip in CI; API test suite ~5x faster (per-hash scrypt cost, N=1024 only under NODE_ENV=test).
> - **Deploy status (2026-12-29):** `deploy-api.yml` and `backup-verify.yml` are **manual `workflow_dispatch` only** for now; the automatic push trigger and weekly schedule are commented out in the workflow files until the VPS and R2 exist.
> - **Still open:** Phase 0 decisions (§13) and real provider provisioning (VPS, R2, Tunnel, Pages); a first real run of the deploy and backup-verify workflows (both skipped for now per owner decision). The §3 table below is the 2026-12-25 snapshot and is kept for history.
## 1. Goal and assumptions

The goal is a production setup that a small construction business can afford and operate without a dedicated DevOps person.

Assumptions:

- Internal system for one company; no public sign-up. Initial scale is roughly 5–30 named users across `engineer`, `warehouse`, `office`, and `admin`.
- Traffic is concentrated during working hours with low write concurrency.
- Cost matters more than 24/7 high availability. A short maintenance window outside peak hours is acceptable.
- The web console stays on Cloudflare Pages.
- Mobile will be connected to the same API later, not part of launch.

Production targets:

| Target | Value |
| --- | --- |
| Availability | Working-hours availability; single server is acceptable for launch |
| RPO (maximum acceptable data loss) | ≤ 1 minute |
| RTO (time to restore service) | ≤ 1 hour, target 30 minutes |
| Web rollback | Under 5 minutes (Pages deployment history) |
| API rollback | Under 10 minutes (previous image tag) |
| Fixed cost before domain | Roughly US$6–12/month |
| Demo data in production | None; demo passwords disabled |

## 2. Recommendation

**Launch architecture: Cloudflare Pages + one small VPS running the Bun API in Docker + SQLite on a persistent volume + Litestream continuous backup to Cloudflare R2 + Cloudflare Tunnel + GitHub Actions.**

Why this is the right first production step:

- The frontend is already a static Vite SPA and fits Cloudflare Pages with no architectural change.
- The API keeps Elysia + `bun:sqlite`; there is no database rewrite before launch.
- SQLite is a good fit for this workload: small data set, single writer, one API process.
- Cloudflare Tunnel removes the need for inbound ports on the VPS. The API is reached through Cloudflare, and the origin only makes outbound connections.
- Litestream streams SQLite changes to R2, giving off-site point-in-time recovery without running a database server.
- The VPS is a single point of failure. That is an explicit trade-off for cost and simplicity; tested backups make it recoverable.

### Why not run the backend on Cloudflare too?

Cloudflare Workers cannot run the current backend as-is: it depends on the Bun runtime and `bun:sqlite`. Moving to Workers would require porting the data layer to D1 (or another database), reworking SQLite transactions, and re-testing the workflow. For a small business, that rewrite and D1's constraints are not worth it today.

### Options compared

| Option | Monthly cost (approx.) | Code change | Maintenance | Verdict |
| --- | --- | --- | --- | --- |
| **A. VPS + SQLite + Litestream → R2** | US$6–12 | Low | You patch one OS/container | **Recommended now** |
| B. API on a PaaS (Fly.io / Railway) + managed Postgres (Neon / Supabase) | US$25–40+ | Medium–high: rewrite queries and transactions | Lowest server ops; vendor handles DB backups/HA | **Move here when growth triggers are hit** |
| C. Cloudflare Workers + D1 | US$0–5+ | High: rewrite runtime and data layer | Low ops, different limits | Not recommended for this codebase now |

**Triggers to move from A to B (Postgres + managed runtime):**

- Sustained need for more than one API instance or zero-downtime deploys.
- More than roughly 30–50 concurrent users, or sustained write contention / `SQLITE_BUSY` errors.
- A contractual 24/7 availability requirement that makes a single VPS unacceptable.
- Database size or backup/restore time becomes operationally painful.
- No one is willing to own monthly VPS patching and restore drills.

Do not run multiple API instances against the local SQLite file. Scaling out means moving to Postgres first.

## 3. Current state and gaps

Findings from the current codebase that block or complicate production:

| Area | Current state | Production risk | Priority |
| --- | --- | --- | --- |
| Demo seeding | `apps/api/src/db.ts` creates demo users (`somchai`, `ploy`, etc. with `demo1234`) when `users` is empty, and seeds a sample project when `projects` is empty. | **Critical:** an empty production database gets known admin passwords and fake data. | P0 |
| Web auth | `apps/web/src/shared/lib/apiClient.ts` stores the bearer token in `localStorage`; API sessions are opaque tokens kept for 7 days. | Token theft via any XSS; token exposed to client JS. | P0 |
| CORS | API uses `.use(cors())` with defaults (open). | Any website can call the API from a logged-in user's browser if credentials are added. | P0 |
| Login protection | No rate limiting or lockout on `/api/auth/login`. | Password guessing against known usernames. | P0 |
| Budget guard | Over-budget routing to `pending_admin` is checked only when a requisition is created (`createRequisition`). Two pending requisitions can each fit the budget, then both be issued and exceed it without admin approval. | Financial control can be bypassed. | P0 |
| Money precision | Amounts are `INTEGER` baht and accepted as JS numbers; no satang/decimal representation. | Rounding errors and unreliable totals. | P0 |
| Traceability | Requisitions do not record who created/approved/rejected/issued them; no audit log; stock changes have no movement ledger. | Cannot explain who changed stock, cost, price, or approvals. | P0 |
| Schema management | Schema is created with `CREATE TABLE IF NOT EXISTS` in `db.ts`; no migrations. | Cannot safely evolve the database or roll out schema changes. | P0 |
| Backups | Single file at `apps/api/data/erpkae.db`; no off-site copy, retention, or restore procedure. | Total data loss if the disk or host fails. | P0 |
| API errors | The 500 handler returns internal error text in `details`; no request IDs or structured logs. | Leaks implementation details; hard to debug incidents. | P0 |
| CI/CD | No Dockerfile, workflow, or deployment config; API runs via `bun src/index.ts`. | Manual, unrepeatable deploys; no rollback path. | P0 |
| Frontend deploy | SPA uses `VITE_API_BASE_URL` (defaults to `/api`), which is Pages-friendly. No explicit SPA fallback file yet. | Deep links can 404 depending on hosting config. | P0 |
| Mobile | `apps/mobile` is a local Zustand demo; not connected to the API. | Excluded from launch scope; must not be presented as live. | — |

**P0** = must be resolved before real company data and users are put in the system. P1 items (stock reservation/ledger, MFA for admin/office, admin session revocation, staging environment, automated API test suite in CI) should follow in the first month. Some of them are included in the delivery phases below because they reduce launch risk.

## 4. Target architecture

### 4.1 Diagram

```text
                           Cloudflare edge
  ┌────────────────────────────────────────────────────────────────┐
  │  app.example.com (Pages)          api.example.com (proxied)    │
  │  React + Vite SPA                 TLS · WAF · no API caching   │
  └───────────────┬───────────────────────────────┬────────────────┘
                  │ static assets                 │ HTTPS /api/*
                  ▼                               ▼
           Pages CDN / assets              Cloudflare Tunnel
                                                  │ outbound-only
  ┌──────────────────────── VPS (Singapore) ──────┼───────────────┐
  │  cloudflared container ──► api container (Bun + Elysia)       │
  │                                   │                           │
  │                            /data/erpkae.db  (SQLite, WAL)     │
  │                                   │                           │
  │                            Litestream (same container)        │
  └───────────────────────────────────┼───────────────────────────┘
                                      ▼ encrypted, outbound
                            Cloudflare R2 (private bucket)
                            continuous replica + daily archives

  GitHub Actions: CI, image build, deploy, smoke test, rollback trigger
  External uptime monitor → alert channel (email / LINE bot / webhook)
```

### 4.2 Domains and environments

| Environment | Web | API | Notes |
| --- | --- | --- | --- |
| Local | `http://localhost:5173` | `http://localhost:3000` via Vite proxy | Demo seed allowed with explicit flag |
| Production | `https://app.example.com` | `https://api.example.com` | Custom domains only |
| Staging (recommended, Phase 2+) | `https://staging-app.example.com` | `https://staging-api.example.com` | Separate database and R2 prefix; never shares production data |
| Pages previews (`*.pages.dev`) | Auto-generated | None / staging | Cross-site from `api.example.com`, so production auth cookies will not work. Previews must not test login against production. |

Using subdomains of the same registrable domain (`example.com`) makes `app.example.com` → `api.example.com` **same-site** (though cross-origin). That is what allows a `SameSite=Lax` session cookie on the API subdomain.

### 4.3 Cloudflare Pages settings

| Setting | Value |
| --- | --- |
| Root directory | `/` (monorepo root) |
| Install command | `pnpm install --frozen-lockfile` |
| Build command | `pnpm --filter @erpkae/web build` |
| Output directory | `apps/web/dist` |
| Build env var | `VITE_API_BASE_URL=https://api.example.com/api` |
| SPA fallback | Add `apps/web/public/_redirects` with `/* /index.html 200` |
| Production branch | `main` |
| Custom domain | `app.example.com` |

Notes:

- `VITE_API_BASE_URL` is baked in at build time and is **not** a secret. Never put server credentials in Pages variables.
- The client appends paths such as `/projects` to the base, so the production value must end in `/api`.
- Pin the pnpm version in root `package.json` (`packageManager`) so local and Pages/CI builds match.

### 4.4 Cloudflare edge and Tunnel

- `api.example.com` is a proxied (orange-cloud) DNS record pointing to a Cloudflare Tunnel. TLS terminates at Cloudflare.
- The `cloudflared` container on the VPS runs with a tunnel token and routes only `api.example.com` → `http://api:3000`.
- No inbound ports 80/443 are opened on the VPS. SSH is restricted to admin IPs with keys only.
- Cloudflare rules: bypass cache for `/api/*` and `/health`; apply request size limits; block obvious bad traffic; app-level rate limiting on login is mandatory because edge rate-limit availability depends on plan.
- API responses with authenticated data must send `Cache-Control: no-store`.

### 4.5 Authentication flow (target)

1. Browser calls `POST /api/auth/login` with `credentials: 'include'`.
2. API validates credentials and sets a host-only cookie: `erp_session=<random 256-bit token>; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`.
3. The web login response does **not** return the token to JavaScript. The browser stores the cookie automatically.
4. Subsequent fetches use `credentials: 'include'`; the API accepts the session from the cookie. CORS is restricted to `https://app.example.com` with `credentials: true`.
5. Mutating requests additionally validate the `Origin` header against the allowlist (defense in depth on top of `SameSite=Lax`).
6. Logout clears the cookie and deletes the session server-side. `401` clears UI auth state only.
7. Mobile, when connected later, uses a separate bearer-token login flow and stores the token in Expo SecureStore, not `localStorage`.

Implementation notes:

- Keep `localStorage` only for non-sensitive UI preferences (e.g., theme).
- Previews on `*.pages.dev` are cross-site to `api.example.com`; do not weaken production cookies with `SameSite=None` just to make previews work. Use staging or skip authenticated preview tests.
- Optionally hash session tokens at rest in SQLite as defense in depth; the token is already random and opaque.
- Add an admin/CLI way to revoke all sessions for a user (leaver or suspected compromise).

## 5. Production flows

### 5.1 Web release flow

1. Open a PR. CI runs typecheck, design check, tests, and `pnpm --filter @erpkae/web build`.
2. Merge to `main`. Cloudflare Pages builds with production env vars and deploys.
3. Post-deploy smoke: load `app.example.com`, verify assets and API base URL (optional Playwright check).
4. Rollback: use Pages deployment history to instantly promote the previous deployment.

Web deploys do not touch the database. API changes that web depends on must be deployed first and stay backward-compatible for at least one release.

### 5.2 API release and migration flow

Target pipeline:

1. PR CI: typecheck, API tests against a temporary SQLite database, build Docker image (no push).
2. Merge to `main`: build and push `ghcr.io/<org>/erpkae-api:sha-<short>` (immutable tag).
3. Deploy job opens an SSH session to the VPS using a restricted deploy key:
   1. Verify the current image tag and keep previous images on disk for rollback.
   2. Pull the new image.
   3. Brief maintenance window: `docker compose stop api`. The small business accepts seconds of downtime; zero-downtime is a Phase 2+ concern.
   4. Run migrations in a **one-off container that bypasses the Litestream entrypoint** (e.g., `entrypoint: ["bun", "run", "db:migrate"]`) using the new image. Only the `api` service may run Litestream.
   5. Start the new `api` container; wait for `/health` and container health check.
   6. Run authenticated smoke tests with dedicated smoke credentials stored in GitHub secrets.
   7. If smoke fails: redeploy the previous image tag. Migrations are expand-only, so the previous image remains compatible. Alert the owner.
   8. If the failure involves data or schema damage: stop and use the restore flow instead of retrying blindly.
4. Record release in the runbook/log with image tag, time, and result.

Migration rules that make rollback safe:

- Migrations are forward-only, numbered, reviewed, and applied in a transaction where SQLite allows.
- Use expand/contract for breaking changes: add new columns/tables → deploy code that uses them → remove old structures in a later release.
- Never edit a migration that has already run in production.
- Never rely on destructive down migrations. Roll back code; restore data from backups if needed.
- Take/verify a backup immediately before any destructive or table-rebuilding migration.

### 5.3 Backup, restore, and disaster recovery flow

**Backup layers (target):**

| Layer | Mechanism | Frequency | Retention | Purpose |
| --- | --- | --- | --- | --- |
| Continuous PITR | Litestream → private R2 bucket | Continuous (roughly 1-second sync; RPO ≤ 1 min) | 30 days | Recover from bad writes, corruption, mistaken deletes |
| Daily archive | `VACUUM INTO` (or `.backup`) + gzip + SHA-256 checksum → R2 `daily/YYYY-MM-DD.db.gz` | Daily | 90 days, keep 12 monthly | Extra safety against replica corruption or retention gaps |

Backup rules:

- R2 bucket is private; access token is scoped to this bucket only (Object Read & Write). No public bucket URLs.
- The local DB is the serving copy. An R2 outage must not take the API down; it must raise a "replication stale" alert.
- Enable R2 lifecycle rules for daily archives and object versioning. Monitor backup freshness automatically (alert if the newest replica is older than 2 minutes—Litestream normally syncs within seconds—or the daily archive is missing/invalid).
- Encrypt at rest via R2 default encryption; all traffic to R2 is TLS.

**Restore procedure (to be wrapped in `scripts/restore.sh` and `scripts/db-verify.sh`):**

1. Stop writes: `docker compose stop api`.
2. Preserve the current file: copy `/data/erpkae.db` to `/data/erpkae.before-restore-<timestamp>.db` (never overwrite or delete evidence).
3. Restore from the chosen Litestream timestamp (or the daily archive) into a new file.
4. Verify: `PRAGMA integrity_check;`, `PRAGMA foreign_key_check;`, compare key row counts, confirm the expected admin can log in.
5. Swap the restored file into place, start the API, run smoke tests, and watch logs/alerts.
6. For an accidental row deletion discovered within 30 days, prefer restoring to a side database and merging back only the lost rows rather than overwriting newer production data.
7. Write a short incident note: cause, data-loss window, recovery timestamp, follow-up action.

**Full VPS loss (disaster recovery):**

1. Provision a fresh VPS from the documented bootstrap steps (install Docker, create deploy user, clone deploy config, set secrets).
2. Install the latest pinned API image and start `cloudflared` with the same tunnel token (ensure the old host is offline so only one tunnel replica is running if that matters for your routing).
3. Restore the latest database from R2 before starting the API for real traffic; verify and run smoke tests.
4. DNS stays unchanged because it points to the tunnel. Target RTO: under 1 hour; target RPO: under 1 minute.

### 5.4 Incident response (minimum)

| Situation | First action | Recovery |
| --- | --- | --- |
| API down / health check fails | Check uptime alert → SSH → `docker compose ps` and `logs api` | Restart container; if crash-looping, roll back image; inspect data if needed |
| Bad API release | Roll back to previous image tag | Keep DB expand-only; fix forward |
| Bad web release | Roll back via Pages deployment history | Redeploy after fix |
| Data corruption / bad migration | Freeze writes, preserve files, identify timestamp | PITR restore to side DB, verify, merge/swap |
| VPS lost | Point tunnel token/DNS unchanged on new host | Rebuild host, restore from R2 |
| R2/backup failure | API keeps serving from local DB | Fix credentials/network; check replication catches up; do not ignore > 24h |

Owner and alert channel must be documented before go-live.

## 6. Backend maintenance

### 6.1 Container layout

- **Image:** multi-stage Dockerfile in `apps/api/Dockerfile`, built from repo root, with pinned Bun base image and pinned Litestream binary. Production dependencies only, non-root runtime user, `/data` owned by that user.
- **Entrypoint:** if `$DATABASE_PATH` does not exist, restore from R2 (skipping when no replica exists yet on first boot); then `exec litestream replicate -exec "bun src/index.ts"` so Litestream is the supervisor and forwards signals for a clean shutdown.
- **Health check:** `GET /health` (public, returns service status only; no secrets). Docker healthcheck + external uptime monitor both use it.
- **Exactly one replicator:** only the `api` container runs Litestream. Migration/backup one-off containers bypass the entrypoint.

Target `deploy/compose.yaml` services on the VPS:

| Service | Image | Ports | Notes |
| --- | --- | --- | --- |
| `api` | `ghcr.io/<org>/erpkae-api:<sha>` | Internal `3000` only (`expose`) | `restart: unless-stopped`, volume `erpkae-data:/data`, env file, healthcheck, log rotation (10 MB × 3), memory limit ~512 MB |
| `cloudflared` | Pinned `cloudflare/cloudflared` | None | `tunnel --no-autoupdate run`, `TUNNEL_TOKEN` from env, depends on healthy `api` |
| `daily-backup` (or host timer) | `api` image with backup entrypoint | None | Runs `scripts/daily-backup.sh` on a schedule; uploads + checksums to R2 |

### 6.2 Runtime configuration

| Variable | Production value | Where | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | `production` | API env | Disables dev behavior/error details |
| `PORT` | `3000` | API env | Internal only |
| `DATABASE_PATH` | `/data/erpkae.db` | API env | Persistent volume, never inside the container layer |
| `APP_ORIGIN` | `https://app.example.com` | API env | Used for CORS and Origin checks |
| `SEED_DEMO` | `false` | API env | Default must be false; demo seed only by explicit local command |
| `LITESTREAM_*` / `R2_*` | Scoped bucket credentials | API env only | Never in repo or frontend; `.env` mode `0600` |
| `TUNNEL_TOKEN` | Cloudflare tunnel token | `cloudflared` env only | Not passed to API |
| `VITE_API_BASE_URL` | `https://api.example.com/api` | Pages build env | Public, build-time |
| Smoke test credentials | Dedicated limited account | GitHub environment secret | Not the admin account |

Use GitHub Environments and repository secrets for CI; keep a copy of secret ownership/recovery in the company password manager.

### 6.3 VPS baseline

- Provider/region: small instance in Singapore (closest low-latency region to Thailand), 2 vCPU / 2 GB RAM / 40 GB SSD is sufficient to start.
- OS: current Ubuntu LTS, automatic security updates enabled, server timezone UTC (the API stores UTC timestamps; display converts to local time).
- Docker Engine + Compose plugin from Docker's official repository; deploy user with SSH key only. Remember the `docker` group is root-equivalent: restrict who has that access.
- Host firewall: deny all inbound except SSH from admin IPs. No database port and no HTTP(S) port exposed.
- Cloudflare Tunnel token and deploy config stored on host with least-privilege permissions; infrastructure files (`compose.yaml`, scripts) live in this repo, secrets do not.
- Do not use Watchtower or automatic `latest` updates in production. Deploy explicit immutable image tags.
- Keep at least the last 3 API images on the host for rollback.

### 6.4 Patching and ownership

| Cadence | Task |
| --- | --- |
| Automatic | OS security updates, container restart policy, TLS/edge protection, Litestream replication |
| Monthly | Merge dependency/base-image update PRs (Renovate or Dependabot), rebuild and deploy API image, run `bun audit`/equivalent, review Cloudflare and VPS access list |
| Quarterly | Review Cloudflare/VPS/R2/GitHub account owners, rotate deploy key and R2 token, re-test DR rebuild |
| On staff change | Deactivate ERP account immediately, revoke sessions, rotate shared secrets if that person had access |

### 6.5 Monitoring and alerts

Keep it small but real:

- **Uptime:** external monitor hitting `https://api.example.com/health` every minute, alert after 2 consecutive failures; also monitor `https://app.example.com` for HTTP 200.
- **Host health:** cron script checks disk > 75%, memory > 85%, API container health/restarts, and sends an alert (email or LINE bot/webhook). Use a dead-man's-switch ping (e.g., healthchecks.io) so a broken cron also alerts.
- **Backup health:** alert if the Litestream replica is older than 2 minutes, daily archive is missing, checksum fails, or the restore-test job fails.
- **Errors:** structured JSON logs with request ID, user ID (not password/token/cookie), status, latency; alert on sustained 5xx rate or a spike in login failures. Do not log request bodies containing credentials.
- **Log rotation:** Docker `json-file` with `max-size: 10m`, `max-file: 3`. Ship logs off-host only if incident needs justify it.
- No Prometheus/Grafana stack for launch. Revisit if incident debugging requires metrics.

## 7. Database maintenance

### 7.1 SQLite operating rules

- One API process owns the database file; no horizontal scaling, no multiple writers.
- Keep the database on the VPS local SSD in the Docker volume; never on NFS/SMB/shared storage.
- Keep `PRAGMA journal_mode = WAL` (already set). Add `PRAGMA busy_timeout = 5000` and use `PRAGMA synchronous = FULL` for financial durability (small write volume makes the cost negligible).
- Do not edit the production database manually with SQLite CLI. All changes go through migrations or reviewed admin scripts, after a backup.
- Clean up expired sessions periodically (already done on login; add a scheduled cleanup as data grows).
- Monitor DB/WAL size and volume free space. `VACUUM` is rarely needed; if a large delete occurs, schedule it during a maintenance window.
- File permissions restricted to the API container user; backups inherit R2 private access controls.

### 7.2 Schema migrations

Transition from ad-hoc `CREATE TABLE IF NOT EXISTS` to versioned migrations:

- Add `apps/api/migrations/001_baseline.sql` representing the current production schema (plus the Phase 1 schema fixes below).
- Add a `schema_migrations` tracking table and a `bun run db:migrate` runner that applies pending files in order inside a transaction and fails loudly on error.
- Keep `PRAGMA foreign_keys = ON` during migrations; use SQLite's table-rebuild pattern only when necessary and with foreign keys handled correctly.
- Test every migration against a copy of production-like data locally or in staging before deploy. For the first production launch, dry-run the full migration chain on a restored copy.
- Backfill large changes in batches; avoid long write locks during working hours.

### 7.3 Accounts and seed data

- Production must run with `SEED_DEMO=false`; demo users and sample project must never be created there.
- First admin is created by an explicit one-off CLI/script with a strong random password delivered once, then changed at first login or stored in the company password manager.
- Each staff member gets their own account; no shared logins. Document how to disable accounts and revoke sessions.
- Keep the demo seed only as an explicit `bun run seed:demo` for local development and demos; never bundled into a production startup path.

### 7.4 P0 data model fixes (before real data)

These are small schema/behavior changes that prevent financial errors:

1. **Money:** store amounts in satang (integer minor units) or fixed decimal strings. Update API validation and UI formatting consistently. Migration must convert existing demo/dev rows only after confirming the intended unit.
2. **Over-budget guard:** budget check must account for money already committed by other pending requisitions, or be re-checked atomically at issue time. Example rule: at issue, if `task.actual_cost + req.total_cost > task.budget` and the requisition was not explicitly admin-approved, block the issue and route it back to `pending_admin`. Cover this with tests.
3. **Actor fields:** add `created_by`, `approved_by`, `rejected_by`, `issued_by` (and timestamps) on requisitions; include `updated_at` where useful.
4. **Audit log:** append-only `audit_log` rows for login failures/success (optional), approvals, rejections, issues, price changes, stock receipts, progress updates, and account changes: actor, action, entity type/ID, before/after values, timestamp.
5. **Workflow tests:** protect these rules with integration tests: role permissions, price hiding for non-office roles, over-budget approval cannot be bypassed, issuing is atomic and idempotent, stock and actual cost update exactly once.

P1 follow-ups: stock movement ledger and requisition reservations, so physical counts and pending demand are visible and reconcilable.

### 7.5 Routine maintenance calendar

| When | Task | Who |
| --- | --- | --- |
| Continuous | Litestream replication, uptime checks, host/backup alerts | Automated |
| Daily | Daily archive uploaded with checksum | Automated |
| Weekly (5–10 min) | Review alerts/dashboard, confirm backups fresh, check disk/volume, confirm no unexpected logins or 5xx spike | Named owner |
| Monthly (30–45 min) | **Restore drill** into a temporary file, run `integrity_check` + `foreign_key_check` + smoke test; review accounts/sessions; merge dependency updates; check R2 lifecycle and VPS disk | Named owner |
| Quarterly (1–2 h) | Full disaster-recovery exercise: rebuild VPS from scratch, restore from R2, smoke test; rotate secrets; review access list | Owner + technical contact |
| Per release | Dry-run migration on copy, deploy, smoke, rollback check | CI + deployer |

A restore is not "verified" until the restored database has been opened, integrity-checked, and used by the API in a smoke test.

### 7.6 Growth path to Postgres

When a growth trigger in Section 2 is reached:

1. Introduce a query layer or ORM (e.g., Drizzle) and a repository interface; keep SQLite in local dev if useful.
2. Create managed Postgres (e.g., Neon) in Singapore, with point-in-time recovery and separate staging/production databases.
3. Port schema/migrations; replace integer-epoch patterns with proper `timestamptz`; keep monetary values in integer satang or `numeric`.
4. Rehearse migration with a recent production backup; cut over during a short maintenance window; verify row counts and smoke tests.
5. Keep the final SQLite backup and R2 replica for a defined retention period before decommissioning.
6. Move API to a managed runtime or multiple instances behind a load balancer only after Postgres is in place.

## 8. Security checklist (pre-launch)

- [ ] `SEED_DEMO=false` in production; demo accounts and sample data absent; real individual accounts created.
- [ ] Strong password policy; login rate limiting at app level (e.g., per username + IP with backoff); generic login errors; optional TOTP for admin/office in P1.
- [ ] Web session in `HttpOnly; Secure; SameSite=Lax` cookie; no auth token in `localStorage`; `credentials: 'include'` on fetch.
- [ ] CORS restricted to `APP_ORIGIN` with credentials; Origin check on state-changing requests; API responses `Cache-Control: no-store`.
- [ ] RBAC enforced server-side on every endpoint; cost/price fields redacted by role; tests cover both.
- [ ] Internal error details hidden in production 500 responses; no stack traces or SQL text sent to clients; request IDs in logs.
- [ ] Security headers at edge/API: HSTS, `X-Content-Type-Options: nosniff`, frame deny (`X-Frame-Options`/CSP `frame-ancestors`), `Referrer-Policy`, `Permissions-Policy`; HTTPS only.
- [ ] Session revocation path for leavers; session TTL reviewed (7 days or shorter with idle timeout); expired sessions cleaned.
- [ ] VPS: SSH keys only, restricted source IPs, no root password login, firewall denies inbound except SSH, OS security updates automatic.
- [ ] Cloudflare account/API tokens least privilege; R2 token scoped to backup bucket; tunnel token secret; bucket not public.
- [ ] Secrets only in GitHub Environments/VPS `.env` (0600) and password manager; never in git; frontend has only public `VITE_*` values.
- [ ] Dependency/base-image patch cadence assigned; lockfile committed; no auto-deploying `latest`.
- [ ] PDPA/privacy basics: access limited to staff who need it, backup retention documented, leavers removed promptly, know what personal data is stored and where.

## 9. CI/CD design

### 9.1 Pipelines

| Trigger | Jobs | Notes |
| --- | --- | --- |
| Pull request | Install (`--frozen-lockfile`), `pnpm typecheck`, `pnpm design:check`, API integration tests, web build, API Docker build (no push) | Required status checks for `main`; no secrets exposed to PRs |
| Push to `main` — web | Cloudflare Pages Git integration builds/deploys using production env | Optional smoke check |
| Push to `main` — API | Build + push image to GHCR with `sha-<short>` tag; deploy to VPS via SSH; stop → migrate → start → health/smoke; auto-rollback image on failure; notify | Use GitHub Environment `production` with protection rule/reviewer |
| Scheduled (monthly at minimum) | Restore latest R2 backup into CI temp DB, run integrity/foreign-key checks and API smoke tests; notify on failure | Automates the restore drill evidence |

Rules:

- Protect `main`: PR required, CI green, no direct pushes; production deploy only from `main`.
- Use a dedicated CI SSH deploy key restricted to the deploy user/host; never store a personal admin key.
- Build images reproducibly; pin Bun/Litestream/cloudflared versions.
- Keep deployments explicit; no auto-updating watchtower.

### 9.2 Secrets map

| Secret | Stored in | Used by |
| --- | --- | --- |
| R2 bucket token + endpoint/account ID | VPS env (and backup-verify workflow env if automated) | Litestream + daily backup |
| Cloudflare Tunnel token | VPS env | `cloudflared` |
| `VITE_API_BASE_URL` | Pages build env (public) | Web build |
| VPS host/user/SSH key | GitHub Environment secret | API deploy job |
| GHCR pull token | VPS Docker login (read-only) | Image pulls |
| Smoke test credentials | GitHub Environment secret | Post-deploy smoke |
| Alert webhook / dead-man's-switch URL | VPS env + GitHub | Monitoring |

If using Cloudflare Pages Git integration, no Cloudflare API token is needed in GitHub. Otherwise store a narrowly scoped Pages deploy token.

### 9.3 Target repository additions

| Path | Purpose |
| --- | --- |
| `apps/api/Dockerfile`, `apps/api/docker-entrypoint.sh` | API + Litestream runtime image |
| `apps/api/migrations/`, `apps/api/src/migrate.ts`, `apps/api/src/bootstrap.ts` | Versioned migrations and first-admin bootstrap |
| `deploy/compose.yaml`, `deploy/.env.example`, `deploy/README.md` | VPS services and bootstrap steps (no real secrets) |
| `scripts/daily-backup.sh`, `scripts/restore.sh`, `scripts/db-verify.sh`, `scripts/smoke.sh` | Tested operational procedures |
| `apps/web/public/_redirects` | SPA fallback for Pages |
| `.github/workflows/ci.yml`, `.github/workflows/deploy-api.yml`, `.github/workflows/backup-verify.yml` | CI, CD, scheduled restore check |
| `docs/runbook.md` | Live operational runbook (URLs, contacts, commands, incident notes) |

## 10. Cost estimate

Approximate monthly costs; verify current provider pricing before purchase. A fuller breakdown, near-zero alternatives, and a launch budget are in [`hosting-costs.md`](./hosting-costs.md).

| Item | Estimate | Notes |
| --- | --- | --- |
| Cloudflare Pages | $0 | Free tier is enough for internal traffic |
| Cloudflare DNS + Tunnel | $0 | Tunnel is free with Cloudflare |
| Cloudflare R2 | < $0.10 | Small database backups; egress free; storage pennies |
| VPS (2 vCPU / 2 GB / 40 GB, Singapore) | $5–10 | Single point of failure |
| External uptime monitor / dead-man's-switch | $0 | Free tiers sufficient |
| GitHub + GHCR | $0 | Free tier for small private repo/images |
| Domain | ~$1–1.50/month amortized | Typically $10–18/year |
| **Total (Option A)** | **~$6–12/month + domain** | Before any paid edge rate-limit/WAF plan |
| Alternative B (managed Postgres + PaaS) | ~$25–40+/month | Higher reliability/less ops, more migration work |

Set a billing alert with the VPS and Cloudflare/R2 providers.

## 11. Delivery phases

Rough estimate: 1–2 weeks for one developer, assuming no surprises in Phase 1 workflow fixes.

| Phase | Work | Exit criteria |
| --- | --- | --- |
| **0. Decisions & accounts** (0.5–1 day) | Choose domain, Cloudflare zone, VPS provider/region, alert channel, owners; create R2 bucket and tunnel; document access in password manager | DNS/domain plan, accounts, and owners confirmed |
| **1. App hardening (P0)** (3–5 days) | Disable demo seeding in prod + add bootstrap CLI; cookie auth + CORS + login rate limit + error hiding; money in satang + over-budget race fix; actor fields/audit log; migration baseline + runner; API workflow tests; SPA `_redirects`; pin package manager | Tests green; demo login unavailable in production mode; over-budget path cannot be bypassed; migration dry-run passes on a copy |
| **2. Runtime & durability** (1–2 days) | Dockerfile + entrypoint; compose with API/cloudflared; VPS bootstrap; Litestream → R2; daily archive; restore/verify/smoke scripts | Manual deploy works; restart preserves data; simulated loss of DB/local volume restores from R2 within RTO; restore drill passes |
| **3. CI/CD & domains** (1 day) | GitHub Actions CI/deploy; Pages project + custom domain; API custom domain via tunnel; external uptime and backup alerts; operational runbook | Merge to `main` deploys web and API; health checks and smoke pass; rollback tested; broken health triggers alert |
| **4. Go-live** (0.5–1 day) | Full go-live checklist; restore drill on current release; create real accounts; pilot with 2–3 staff; verify backup/alert cadence | Signed go-live checklist; owner named for weekly/monthly tasks; real workflow (request → issue → budget update) verified end to end |

Do not put real financial data in until Phase 1 P0 fixes and at least one tested restore are complete.

## 12. Go-live checklist

- [ ] Production mode has no demo users or sample data; first admin bootstrapped securely; real accounts use individual logins.
- [ ] Web auth uses HttpOnly cookie; token absent from `localStorage`; CORS allowlist and Origin checks active; login rate limit verified.
- [ ] Money precision fixed; over-budget requisitions require admin approval even under concurrent pending requests; actor/audit trail populated.
- [ ] Typecheck, web build, API tests, and design check pass in CI; migration chain tested on a production-like copy.
- [ ] API image deployed by immutable tag; `/health` green; external uptime alert tested and reaching the right person.
- [ ] Pages app at `app.example.com` with SPA fallback; API at `api.example.com` through Tunnel; previews do not use production auth.
- [ ] Litestream replica current; daily archive exists with checksum; restore drill passed in the last 30 days.
- [ ] VPS firewall/SSH hardening, unattended upgrades, secrets permissions, R2 bucket private, scoped tokens verified.
- [ ] Web and API rollback each tested once; previous images retained.
- [ ] Runbook with URLs, contacts, alert channel, backup locations, restore commands, and release log exists.
- [ ] Named owner for weekly checks and monthly restore drills.

## 13. Open decisions

1. Domain name, registrar, Cloudflare account ownership, and production subdomain names.
2. VPS provider and whether Singapore is the desired region; who holds SSH/Cloudflare access.
3. Confirmation that the business accepts a single-VPS single point of failure with the stated RPO/RTO (otherwise budget for Option B).
4. Whether existing local SQLite data needs migration to production or the company starts with fresh data; this affects the money/precision migration.
5. Scope of Phase 1 workflow fixes (audit log, actor fields, satang conversion) and who approves the rules for over-budget checks at issue time.
6. Mobile launch timing and whether to launch web only first.
7. Alert channel (email, LINE bot, or other webhook) and who is on call.
8. Data retention expectations for backups and personal data (PDPA considerations).
9. Whether a staging environment is funded from day one or added after launch.
