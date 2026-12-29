# ERPKAE Operations Runbook

> **Updated:** 2026-12-29. This runbook covers what is in the repository today.
> The VPS runtime (Docker image, compose stack, Litestream → R2, deploy workflow) is **not built yet** —
> the target is described in [`production-plan.md`](./production-plan.md) and marked *planned* below.

## 1. Environments

| Environment | Web | API | Database | Notes |
| --- | --- | --- | --- | --- |
| Local dev | `http://localhost:5173` (`pnpm web`) | `http://127.0.0.1:3000` (`pnpm api`) | `apps/api/data/erpkae.db` | Demo accounts seeded automatically (`demo1234`) |
| CI | — | `bun test` + `tsc` | Throwaway SQLite per run (`apps/api/tests/setup.ts`) | GitHub Actions, `.github/workflows/ci.yml` |
| Production *(target)* | Cloudflare Pages | VPS behind Cloudflare Tunnel | SQLite on a VPS volume | Not built yet (Phase 2–4 of the production plan) |

Required tools: Node 24 (`.nvmrc`), pnpm 12.0.0 (`packageManager` in root `package.json`), Bun 1.4.1 (`.bun-version`), Docker (for the planned runtime only).

## 2. Accounts

Production starts **without any account** unless you create one explicitly. The API never seeds demo
accounts when `NODE_ENV=production` (unless `SEED_DEMO=true` is set on purpose).

### First admin

Either:

- set `ADMIN_USERNAME`, `ADMIN_PASSWORD` (at least 8 characters) and optionally `ADMIN_NAME` for the
  first start on an empty database — the API creates that admin once, or
- run the CLI against the same `DATABASE_PATH`:

```bash
cd apps/api
bun run create-user -- owner "ชื่อผู้ดูแล" admin
# prints a generated password once; store it in the company password manager
```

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

- One account per person; no shared logins.
- Staff leaving: deactivate immediately, then review `GET /api/audit` for their recent actions.
- Passwords: minimum 8 characters (API enforced); never put real credentials in `SEED_DEMO` databases.
- Sessions: stored hashed (SHA-256) in SQLite, valid for 7 days; `POST /api/auth/password` and the
  admin reset/deactivate actions revoke them. A web session lives in the `HttpOnly; SameSite=Lax`
  cookie `erp_session` (`Secure` when `NODE_ENV=production`); no token is kept in `localStorage`.
  Non-browser clients may send `Authorization: Bearer <token>`.
- Login throttling is in-memory: 10 failed attempts per username from one IP, 30 per IP, per 15 minutes.
  A restart clears the counters.

## 3. Migrations

- Files live in `apps/api/migrations/NNN_name.sql`; `apps/api/src/migrate.ts` applies pending files in
  order, each inside a transaction, and records the checksum in `schema_migrations`.
- The API applies migrations automatically at start (`apps/api/src/db.ts`). To apply without starting
  the server: `cd apps/api && bun run db:migrate`.
- **Never edit a migration that has run anywhere.** Startup refuses to continue if an applied file's
  checksum changed or the file is missing; add a new numbered migration instead.
- Migrations are forward-only. Rename columns instead of changing their meaning (see
  `003_money_satang.sql`, which multiplied every amount by 100 and renamed the columns).
- Take a verified backup before any migration that rewrites data.

Current chain: `001_baseline` → `002_list_indexes_actors` → `003_money_satang`.

Money is integer **satang** (1 baht = 100 satang) everywhere in the database and the API. API fields
carry the unit in their name (`budgetSatang`, `unitPriceSatang`, `snapshotPriceSatang`,
`totalCostSatang`, `actualCostSatang`, `remainingBudgetSatang`, `itemUnitPriceSatang`). The web console
converts to baht only in inputs and display.

## 4. Backup and restore (single SQLite file)

### Backup

```bash
cd apps/api
bun run db:backup            # uses DATABASE_PATH or apps/api/data/erpkae.db
bun run db:backup -- --out /path/to/backups --keep-daily 7 --keep-monthly 12
```

- Takes a consistent snapshot with `VACUUM INTO` (safe while the API is running).
- Opens the copy and checks `PRAGMA integrity_check`, `PRAGMA foreign_key_check` and row counts of
  `projects, tasks, inventory_items, requisitions, users, audit_log`. A copy that fails is deleted and
  the command exits 1.
- Writes `<backup>.sha256` and applies retention (all backups from the last `--keep-daily` days plus
  the newest backup of each of the last `--keep-monthly` months).
- Prints the backup path as the last line of output, so a wrapper can upload it off-site.

Off-site replication (Litestream → Cloudflare R2), a daily upload job and scheduled restore drills are
**planned** (production plan §5.3, Phase 2) and not in the repository yet. Until then, copy each backup
plus its `.sha256` off the server yourself.

### Restore

1. Stop the API (no writes during the swap).
2. Preserve the current files: move `erpkae.db`, `erpkae.db-wal` and `erpkae.db-shm` aside with a
   timestamp. Never delete the evidence.
3. Verify the backup: the SHA-256 of the chosen `erpkae-YYYYMMDD-HHMMSS.db` must match its `.sha256`.
4. Copy the backup to `DATABASE_PATH`, remove any stale `-wal`/`-shm` next to it.
5. Start the API, check `GET /health` (`ok: true`, `demo: false`), sign in as admin and spot-check a
   recent requisition, the budget page and `GET /api/audit`.
6. Record the incident: cause, which backup was used, the data-loss window.

The scripted versions (`scripts/restore.sh`, `scripts/db-verify.sh`) and the Litestream first-boot
restore are **planned** with the container runtime.

## 5. Health, logs and alerts

- `GET /health` (public) returns `{ ok, service, version, commit, demo }`. In production `demo` must be
  `false`. `commit` comes from the `APP_COMMIT` build argument.
- If `demo` is `true` on a deployment holding real data, stop and find out why before entering more
  data: either `SEED_DEMO=true` was set or a demo database was copied. A clean start is a new empty
  database file with `NODE_ENV=production` and an admin created via `ADMIN_*` or `create-user`.
- Each request (except `/health`) logs one JSON line to stdout: `requestId`, `method`, `path`,
  `status`, `ms`. Unexpected errors log `message`/`stack` server-side only; the client receives
  `{ message, requestId }` and nothing else. Ask the user for the request id to find the log line.
- Responses carry `x-request-id`, `x-content-type-options: nosniff`, `x-frame-options: DENY`,
  `referrer-policy: no-referrer`, `permissions-policy`, `Cache-Control: no-store` on `/api/*`, and
  `strict-transport-security` when `NODE_ENV=production`. CORS and state-changing `Origin` checks
  allow only `WEB_ORIGIN`.
- Uptime checks, log rotation and alert routing are **planned** (production plan §6.5).

## 6. Configuration

| Variable | Production value | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Disables demo seeding; makes the session cookie `Secure`; enables HSTS on API responses |
| `PORT` | `3000` | Internal only |
| `HOST` | `127.0.0.1` locally; `0.0.0.0` inside the container network | Never publish the API port publicly; only the tunnel reaches it |
| `DATABASE_PATH` | `/data/erpkae.db` (target) | Must be on a persistent volume, never in the image layer |
| `WEB_ORIGIN` | `https://<web host>` | Comma-separated allowlist for CORS and the Origin check |
| `SEED_DEMO` | unset or `false` | `true` seeds demo accounts (`demo1234`) and sample data — demos/previews only |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_NAME` | optional | First admin only when the `users` table is empty |
| `APP_COMMIT` | image commit sha | Shown by `/health` |
| `VITE_API_BASE_URL` | `https://api.<domain>/api` | Web build-time variable (public, not a secret) |

Secrets live only in GitHub Environments and the server's env file (mode `0600`) plus the company
password manager — never in git. The frontend receives only `VITE_*` values.

## 7. CI

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`:

- **API** — `pnpm install --frozen-lockfile`, `pnpm --filter @erpkae/api typecheck`, `pnpm --filter @erpkae/api test` (Bun, throwaway SQLite).
- **Web** — install, `pnpm design:check`, `pnpm typecheck` (all workspace packages), `pnpm --filter @erpkae/web build`.

Locally: `pnpm --filter @erpkae/api test`, `pnpm typecheck`, `pnpm design:check`, `pnpm --filter @erpkae/web build`.

Still to add: branch protection on `main`, the image build, the deploy workflow, the scheduled
backup-verify workflow.

## 8. Deploy *(planned, not built yet)*

Target flow (production plan §5.2): merge to `main` → API image `ghcr.io/<org>/erpkae-api:sha-<short>`
→ VPS: pull, stop `api`, run `db:migrate` in a one-off container, start, wait for `/health`, run smoke
tests, roll back to the previous image tag on failure. Web: Cloudflare Pages builds `apps/web` with
`VITE_API_BASE_URL=https://api.<domain>/api`; `apps/web/public/_redirects` (SPA fallback) and `_headers`
(security headers) are already in place. A Content-Security-Policy is added once the production API
origin is fixed, because `connect-src` must name it.

Before going live, complete the open decisions in `production-plan.md` §13: domain, VPS provider and
region, alert channel, data retention.

## 9. Incident quick reference

| Symptom | First check | Action |
| --- | --- | --- |
| `/health` shows `demo: true` on real data | `SEED_DEMO`, how the DB was created | Stop writes; recreate from a clean database or a pre-demo backup; admin via `create-user` |
| Login returns 429 | In-memory limiter (10/user, 30/IP per 15 min) | Wait for the window, or restart the API to clear counters |
| Admin locked out | — | `bun run create-user -- <username> "<name>" admin` against `DATABASE_PATH` |
| Suspected password leak | `GET /api/audit` | Users → รีเซ็ตรหัสผ่าน (signs out all devices) or ปิดใช้งาน |
| 5xx response | `requestId` in the response and in the API logs | Read the stack line for that id; fix forward or roll back the image |
| Bad data / corrupted file | Latest verified backup | Restore procedure in §4; keep the damaged file |
| API refuses to start after a migration was edited | `Migration ... was changed after it was applied` | Restore the original migration file; make the change in a new numbered migration |
