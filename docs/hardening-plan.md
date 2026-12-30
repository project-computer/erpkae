# Hardening, performance and production-readiness plan

Updated: 2026-12-31. This document records the hardening pass applied to the codebase and the
agreed path for database bottlenecks, backups, production risk and incremental rollout. It
complements [production-plan.md](production-plan.md) (long-term architecture) and
[runbook.md](runbook.md) (operating procedures).

## 1. What changed in this pass

### API and database (`apps/api`)

- **Atomic write transactions:** every read-check-write flow (create/approve/reject/issue
  requisition, receive stock, set price, add task/material, progress, password and user changes)
  now runs inside a single `IMMEDIATE` transaction (`writeTx`). Two concurrent requests can no
  longer double-issue stock, approve twice, lose a progress increment, bypass the budget guard or
  allocate the same SKU.
- **Snapshot reads:** the requisition page, total count and tab counts are read from one deferred
  read transaction (`readTx`) so the badges always agree with the visible page.
- **Conditional guards in SQL:** stock movements use `WHERE stock >= ?` / `WHERE stock + ? <= ?`
  as a second line of defense, and failures map to the existing 409/400 messages.
- **No N+1:** `getProjects()` loads all tasks in one query and groups them in memory instead of one
  query per project.
- **Hashing outside locks:** scrypt runs before the write transaction for user creation and
  password changes, so password hashing never blocks other writers.
- **Indexes (migration `004_requisition_query_indexes`):** `(project_id, created_at)` for filtered
  requisition lists and `(task_id, status)` for open-cost/budget reservations.
- **Query helpers:** `one/many/run/writeTx/readTx/rowOr404` remove repeated boilerplate and keep
  SQL binding type-safe.
- **Graceful shutdown:** `SIGTERM`/`SIGINT` stops accepting requests, folds the WAL with
  `wal_checkpoint(TRUNCATE)`, closes the database, and force-exits after 10 s if shutdown hangs.

### Backups and recovery

- `db:backup` opens the source with `busy_timeout = 5000` and uses `PRAGMA data_version` to tell
  a concurrent write apart from corruption. A point-in-time `VACUUM INTO` taken during live traffic
  is accepted after its own integrity and foreign-key checks instead of being discarded because the
  live row counts moved.
- `daily-backup.ts` always runs **both** the off-site upload and the replica restore verification
  and reports each independently; either failure fails the run and alerts the monitor.
- The daily backup timer moved from 02:15 UTC (09:15 Bangkok, working hours) to **19:15 UTC
  (02:15 Bangkok)** so `VACUUM INTO` and uploads run outside business hours.

### CI and deploy pipeline

- CI jobs have explicit `timeout-minutes`; typechecking is no longer duplicated across jobs
  (API in the API job, mobile in the web job, web once inside `vite build`), and docs/brand-only
  pushes to `main` skip the pipeline via `paths-ignore`.
- Deploy checks out the **exact built commit SHA** on the VPS instead of `origin/main`, adds SSH
  keepalive/connect timeouts, and verifies `/health.commit` in the API smoke test
  (`EXPECTED_COMMIT`).
- API and web smoke checks are separate steps: a Pages/CSP failure no longer rolls back a healthy
  API image; only an API smoke failure triggers rollback.

### Web (`apps/web`)

- **Route-level code splitting:** every page is `React.lazy` loaded and rendered inside `Suspense` with a
  skeleton fallback; page exports were removed from module barrels so only shared hooks/APIs stay in the
  main chunk.
- **No lost mutation errors:** `Dialog` accepts `locked` and exposes `useDialogLock`; every form dialog
  locks itself while its mutation is pending, and `ConfirmDialog` ignores Esc/Cancel while pending.
- **Fresh embedded data:** receiving stock and setting a price now also invalidate the requisitions
  cache, so `itemStock`/`itemUnitPriceSatang` embedded in requisition rows cannot go stale.
- **Health state and retry:** `ApiStatus` distinguishes checking / online / down; an unreachable
  `/health` surfaces an error with the existing retry action instead of sticking on “กำลังตรวจสอบ API”.
- **Less render and cache work:** `useNotify` selects only the stable notify action (no re-render on
  toast changes), `Intl` formatters are module-level singletons, the sidebar badge shares the
  Dashboard open-list query key, `Select` renders options only while open, and `summarizeProject` is the
  single source for Budget and Dashboard totals.

## 2. Database bottleneck plan

### Current shape (keep until triggers fire)

- One Bun API process owns one SQLite file in WAL mode: `synchronous=FULL`, `foreign_keys=ON`,
  `busy_timeout=5000`. SQLite allows one writer at a time; readers do not block the writer.
- Write transactions are short and synchronous; password hashing runs outside them. This is
  comfortably sufficient for tens of concurrent users and thousands of requisitions per month.
- Guardrails to add and watch (see runbook section 4): request latency p95, `SQLITE_BUSY` count,
  database + WAL size, disk usage > 75 %, backup duration and restore time.

### Trigger thresholds for the next step

Move off single-node SQLite (or add a read/write split) when **any** of these holds for two
consecutive weeks or during a peak event:

| Signal | Threshold | First action |
| --- | --- | --- |
| Concurrent active writers | > 20 sustained, or `SQLITE_BUSY` errors > 0.1 % of writes | Shorten transactions, then Postgres plan |
| p95 write latency | > 100 ms baseline or > 250 ms during peak | Check indexes/queries; plan Postgres |
| Database size / restore time | > 2 GB or restore > 30 min | Archive old requisitions/audit; plan Postgres |
| Reporting/analytics load | Heavy reports slow operational writes | Read replica / nightly snapshot reporting |

### Phased path to PostgreSQL (only when triggered)

1. **Measure first:** keep `EXPLAIN QUERY PLAN` checks for requisition list/search and audit; the
   `004` indexes cover the main filters. No speculative schema changes.
2. **Introduce a store boundary:** keep `apps/api/src/store.ts` as the only SQL entry point (it
   already is), so the Postgres implementation can land behind the same exported functions.
3. **Postgres adapter behind an env flag (`DB_DRIVER=postgres`):** same schema in expanded form
   (`bigint` satang, timestamps with time zone), migrations applied with a Postgres runner,
   sessions table kept or moved to a shared store, plus a connection pool (`max` ~10–20).
4. **Cutover with expand/contract:** dual-run staging on a restored production snapshot; freeze
   writes for a short window; export/import via a one-off script; verify row counts + checksums;
   switch the API env; keep the SQLite file and Litestream replica untouched for 14 days as
   rollback evidence.
5. **Backups after Postgres:** managed daily snapshots + WAL/PITR (or `pg_dump` to R2 with the
   same retention and restore drill), and the same `docs/runbook.md` drill cadence.

Until the triggers fire, do not split reads across processes or run multiple API replicas against
the same SQLite file; the single-writer model is the bottleneck guardrail.

## 3. Backup and disaster-recovery architecture

| Layer | Mechanism | RPO / RTO target | Retention |
| --- | --- | --- | --- |
| Continuous replica | Litestream → private R2 prefix (`LITESTREAM_PATH`) | seconds / minutes | R2 versioning + lifecycle (90 days) |
| Daily archive | `erpkae-backup.timer` 19:15 UTC → verified `VACUUM INTO` → R2 `BACKUP_PREFIX` + `.sha256` | 24 h / ≤ 1 h restore | 7 daily + 12 monthly local; lifecycle 90 daily + 12 monthly in R2 |
| Evidence before restore | copy current DB/WAL and Litestream state **off the failing volume** (host or R2) | n/a | keep until incident closed |
| Restore drills | Monthly: restore latest replica + newest archive to temp and boot API; Quarterly: full DR into a new prefix including PITR `-timestamp` | verifies RTO | retain drill logs |

Rules:

- Never run `restore.sh` in-place without first exporting evidence off `/data` and checking free
  space (needs ~3× DB size). Prefer `--new-prefix` for routine restores; same-prefix is only for a
  documented fresh-volume DR where no newer local state can be overwritten.
- Every migration that rewrites data must be preceded by a verified backup that is copied off the
  volume; automatic rollback is only safe for expand-only migrations. If a data-rewriting migration
  runs, halt on failure for an operator restore decision instead of blind image rollback.
- Use a **read-only, bucket-scoped R2 token** for CI restore drills and `fetch-archive.ts`; keep
  the read/write token only in the server environment.
- Enable the weekly `backup-verify.yml` schedule once R2 is provisioned and require non-empty
  heartbeat/backup ping URLs in production validation; a failed drill must page a human, not only
  post a GitHub notification.

## 4. Production risk register

| Risk | Impact | Mitigation now | Follow-up |
| --- | --- | --- | --- |
| Concurrent writes double-issue / overspend | Data corruption | `writeTx` + SQL guards + tests | Keep concurrency test in CI |
| Failed backup hidden by upload failure | Data loss | independent upload + replica checks; timer at night; data_version-aware verification | Schedule drill + paging webhook |
| Bad deploy rolled back after data migration | Data loss | expand-only migration rule; smoke commit check | Pre-migration backup + gate in `release.sh` |
| Stale image passes smoke | Wrong version live | `EXPECTED_COMMIT` check; exact SHA checkout on VPS | Promote CI image digest instead of rebuilding |
| Web deploy ahead of API | Broken UI | backward-compatible API contract | Stage web release behind API release |
| Demo data in production | Exposed sample logins | `/health.demo`, smoke refuses demo, `SEED_DEMO=false` in prod | Keep `create-user` bootstrap audited |
| Single process / VPS outage | Downtime | Litestream restore + documented DR runbook | Staging + quarterly drill with measured RTO |
| Secrets over-scoped (R2 token, SSH key) | Blast radius | environment-scoped GitHub secrets; SSH host pin | Read-only CI token; rotate keys quarterly |
| Dependency / supply chain | RCE / data leak | frozen lockfile, `pnpm audit --audit-level high` in CI, Dependabot | Review audit schedule and pin actions by SHA |
| Disk growth (backups, evidence, WAL) | Outage | retention in `backup.ts`; WAL checkpoint on shutdown | Disk > 75 % monitor + evidence/import retention |

## 5. Incremental rollout plan

1. **Phase 0 — verify locally (done in this change):** `lint`, `knip`, `typecheck`,
   `design:check`, API tests (129), web build, mobile web export.
2. **Phase 1 — staging with real-shape data:** deploy `main` to a staging compose project sharing
   no bucket prefix with production; restore latest replica there, run pending migrations, run
   authenticated smoke (limited smoke account), and run the restore drill workflow manually.
3. **Phase 2 — production rolling deploy (expand-only):** verify pre-migration backup and copy it
   off volume; deploy immutable image by SHA; run API smoke with `EXPECTED_COMMIT`; then deploy
   web; watch `/health`, p95 latency and error logs for 30 minutes.
4. **Phase 3 — enable automation:** weekly backup drill schedule, R2 lifecycle/versioning, read-only
   CI token, alert webhook, disk/WAL/busy monitors, and the Postgres go/no-go review date.
5. **Rollback policy:** image rollback only when no data-rewriting migration ran; otherwise stop,
   preserve volume, restore from the pre-migration backup into a new prefix, verify with
   `verify-db`, then switch `LITESTREAM_PATH`/DNS with the runbook checklist.
6. **Exit criteria per phase:** all CI checks green, restore drill passes within RTO, no open P0
   risk item, documented owner for on-call and backups.

## 6. Remaining follow-ups (tracked, not yet automated)

- Mobile and web UI audit leftovers: memoize heavy table/queue/detail renders and deduplicate responsive
  table+card row markup, gate KPI bands behind `isLoading` to avoid zero-value flashes, and extract
  shared mobile theme/style caches where not already done in `apps/mobile`.
- Pre-migration backup + migration-applied marker in `deploy/scripts/release.sh` and deploy
  workflow rollback gating (requires staging to test end to end).
- R2 bucket versioning/lifecycle provisioning and a read-only CI token.
- Enable scheduled restore drill + fail ping after R2 is provisioned; add authenticated smoke to
  the drill.
- Promote the CI-built image digest into deploy rather than rebuilding; add actionlint/shellcheck
  and container smoke to CI.
- Disk/WAL/`SQLITE_BUSY`/latency monitoring script and Postgres go/no-go date.
