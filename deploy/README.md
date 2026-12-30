# Deploying ERPKAE on a single VPS

Target: **Cloudflare Pages** (web console) + **one VPS** running the Bun API in Docker with SQLite
on a persistent volume, **Litestream** continuous replication to a private **Cloudflare R2** bucket,
and **Cloudflare Tunnel** (no inbound ports on the VPS). See `docs/production-plan.md` for the
architecture and the reasoning.

## Files

| Path | Purpose |
| --- | --- |
| `apps/api/Dockerfile` | API image: production dependencies (pnpm `12.31.0`), pinned Bun `1.5.0`, pinned Litestream `0.5.21`, non-root `bun` user. Built from the repo root. |
| `apps/api/docker-entrypoint.sh` | Starts `litestream replicate -exec "bun src/index.ts"`. On a fresh volume Litestream restores the latest replica before the API opens the database. |
| `apps/api/litestream.yml` | Litestream config: S3/R2 replica, ~1 s sync, 30-day snapshot retention, optional heartbeat, restore-if-db-not-exists. Only the `api` container runs this. |
| `apps/api/scripts/verify-db.ts` | `bun run db:verify <file>`: integrity check, foreign keys, schema migrations, row counts. |
| `apps/api/scripts/daily-backup.ts` | Local verified backup, archive + `.sha256` upload to the bucket, replica restore check, dead-man ping. |
| `apps/api/scripts/fetch-archive.ts` | Lists / downloads daily archives from the bucket into `/data/import`. |
| `deploy/compose.yaml` | `api` + `cloudflared`, plus one-off jobs (`migrate`, `create-user`, `daily-backup`, `db-verify`, `fetch-archive`, `ops`). |
| `deploy/scripts/*.sh` | Host-side wrappers: `compose.sh`, `release.sh`, `daily-backup.sh`, `db-verify.sh`, `restore.sh`, `smoke.sh`. |
| `deploy/systemd/erpkae-backup.{service,timer}` | Daily backup timer (19:15 UTC = 02:15 Bangkok next day, catches up after downtime). |
| `deploy/.env.example`, `deploy/api.env.example` | Templates for the two env files; real files live only on the server (`0600`). |
| `.github/workflows/deploy-api.yml` | **Manual (`workflow_dispatch` from `main`) only for now**: build/push `ghcr.io/<owner>/erpkae-api:sha-<short>` → deploy via SSH → public smoke test → automatic rollback on failed smoke. |
| `.github/workflows/backup-verify.yml` | **Manual (`workflow_dispatch`) restore drill for now** (weekly schedule commented out until R2 backups run): restore the latest replica + newest daily archive, verify both, boot the API on the restored copy and smoke it. |

## Server layout

```text
/opt/erpkae/app     git clone of this repo (owned by `deploy`)
/opt/erpkae/etc     .env (API_IMAGE, TUNNEL_TOKEN) + api.env (secrets), mode 0600
docker volume       erpkae-data -> /data
  /data/erpkae.db (+ -wal/-shm, .erpkae.db-litestream/)   live SQLite + Litestream state
  /data/backups/    local verified backups (7 daily + 12 monthly), also uploaded to the bucket
  /data/evidence/   preserved files from restores; never deleted automatically
  /data/import/     archives downloaded from the bucket for --archive restores
```

The scripts find the repo from their own location and the env files in `ERPKAE_ETC_DIR`
(default `/opt/erpkae/etc`), e.g.:

```bash
ERPKAE_ETC_DIR=/opt/erpkae/etc /opt/erpkae/app/deploy/scripts/compose.sh ps
```

## 1. One-time provisioning (not done by this repo)

These steps need the accounts/decisions in `docs/production-plan.md` §13 (domain, VPS provider,
Cloudflare zone, R2 bucket, tunnel token). They have **not** been executed against real providers yet.

### VPS

Small Ubuntu LTS instance in Singapore (2 vCPU / 2 GB RAM / 40 GB SSD is enough), timezone UTC:

```bash
# as root
adduser --disabled-password --gecos "" deploy
usermod -aG docker deploy                      # docker group is root-equivalent: restrict who has it
# copy your SSH public key to /home/deploy/.ssh/authorized_keys (mode 600, dir 700)
ufw default deny incoming
ufw allow from <admin-ip> to any port 22 proto tcp
ufw enable                                     # no 80/443/3000; only SSH from admin IPs
timedatectl set-timezone UTC
apt-get install -y unattended-upgrades
```

Install Docker Engine + Compose plugin from Docker's official apt repository (so the `docker compose`
plugin is available). Do not use Watchtower or floating `latest` tags in production.

### Cloudflare

1. **R2 bucket** (private), e.g. `erpkae-backups`. Create an R2 API token scoped to this bucket with
   **Object Read & Write** only; note the Access Key ID, Secret Access Key and endpoint
   `https://<account-id>.r2.cloudflarestorage.com`. Optional lifecycle rule on prefix `erpkae-daily/`
   (e.g. expire after 90 days, or longer per your retention decision).
2. **Tunnel**: Zero Trust → Networks → Tunnels → create a tunnel (cloudflared connector) → copy the
   token from the Docker connector instructions. Add a Public Hostname `api.<domain>` with service
   `http://api:3000` (the container name on the compose network). The token is all the `cloudflared`
   container needs.
3. **Web on Pages** (see `docs/production-plan.md` §4.3): root `/`, install `pnpm install --frozen-lockfile`,
   build `pnpm --filter @erpkae/web build`, output `apps/web/dist`, env
   `VITE_API_BASE_URL=https://api.<domain>/api`, custom domain `app.<domain>`. `_redirects` is in
   `apps/web/public/`; `_headers` (including the Content-Security-Policy with `connect-src` pinned to
   the `VITE_API_BASE_URL` origin) is generated into `apps/web/dist` by `apps/web/vite.config.ts`.
4. **Uptime / dead-man monitors** (outside this repo): external HTTPS check on
   `https://api.<domain>/health` and `https://app.<domain>/`; a healthchecks.io-style ping URL for
   Litestream (`LITESTREAM_HEARTBEAT_URL`, pinged every 5 minutes) and for the daily backup
   (`BACKUP_PING_URL`, success ping; the script calls `<url>/fail` on errors).

### Clone and configure

```bash
# as deploy
sudo mkdir -p /opt/erpkae && sudo chown deploy:deploy /opt/erpkae
git clone https://github.com/project-computer/erpkae.git /opt/erpkae/app
install -d -m 700 /opt/erpkae/etc
install -m 600 /opt/erpkae/app/deploy/.env.example /opt/erpkae/etc/.env
install -m 600 /opt/erpkae/app/deploy/api.env.example /opt/erpkae/etc/api.env
# edit /opt/erpkae/etc/.env      -> API_IMAGE (immutable sha tag), TUNNEL_TOKEN
# edit /opt/erpkae/etc/api.env   -> WEB_ORIGIN, R2 endpoint/bucket/keys, prefixes, optional ping URLs
printf '%s' '<read-only GHCR PAT>' | docker login ghcr.io -u <github-user> --password-stdin
```

`API_IMAGE` is published as `ghcr.io/project-computer/erpkae-api:sha-<short-sha>` by
`.github/workflows/deploy-api.yml`. The package must be readable by the `deploy` user's GHCR token
(`read:packages`).

## 2. First start and first admin

```bash
/opt/erpkae/app/deploy/scripts/compose.sh up -d --wait
/opt/erpkae/app/deploy/scripts/compose.sh logs --tail 30 api
```

On a brand-new volume with an empty bucket, Litestream logs `no backup found, starting fresh`, the
API applies migrations and starts **with no users and demo content disabled** (`/health` shows
`"demo":false`). Create the first admin explicitly — a generated password is printed once:

```bash
/opt/erpkae/app/deploy/scripts/compose.sh run --rm --no-deps create-user owner "ชื่อผู้ดูแล" admin
```

Store that password in the company password manager, sign in at `https://app.<domain>`, and add
staff accounts individually from **ผู้ใช้งาน**. (Alternatively set `ADMIN_USERNAME`/`ADMIN_PASSWORD`
in `api.env` before the first start; it is used only while the users table is empty. Creating the
admin via `create-user` keeps the password out of the env file.)

Check the public endpoint:

```bash
/opt/erpkae/app/deploy/scripts/smoke.sh https://api.<domain> https://app.<domain>
# with a dedicated limited account (role office or engineer), also verifies cookie login and logout:
SMOKE_USERNAME=smoke SMOKE_PASSWORD='...' SMOKE_ORIGIN=https://app.<domain> \
  /opt/erpkae/app/deploy/scripts/smoke.sh https://api.<domain> https://app.<domain>
```

### Daily backup timer

```bash
sudo cp /opt/erpkae/app/deploy/systemd/erpkae-backup.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now erpkae-backup.timer
sudo systemctl start erpkae-backup.service   # run once now and check
journalctl -u erpkae-backup.service -n 40 --no-pager
systemctl list-timers erpkae-backup.timer
```

The service runs as `deploy` (member of the `docker` group). It expects the repo at
`/opt/erpkae/app` and env files at `/opt/erpkae/etc`; adjust `deploy/systemd/erpkae-backup.service`
if your layout differs.

## 3. What the stack does

- **No published ports.** `api` is reachable only on the compose network (`expose: 3000`);
  `cloudflared` makes outbound connections to Cloudflare and routes `api.<domain>` → `http://api:3000`.
- **`api` container**: runs as the non-root `bun` user with `cap_drop: ALL`, `no-new-privileges`,
  512 MB memory limit, json-file logs (10 MB × 3), healthcheck against `http://127.0.0.1:3000/health`
  (requires `ok: true`). Restart policy `unless-stopped`. Stops cleanly in under a second (Litestream
  forwards SIGTERM to Bun, which checkpoints and exits 0).
- **Entrypoint**: `litestream replicate -config /etc/litestream.yml -exec "bun src/index.ts"`.
  If `/data/erpkae.db` is missing, `restore-if-db-not-exists: true` makes Litestream restore the
  latest replica first; on a first-ever boot with no replica it starts fresh. If the restore fails
  (e.g. R2 unreachable on an empty volume) the container exits instead of silently starting empty.
- **One-off jobs** (profile `jobs`, never started by `up`): `migrate` (`bun src/migrate.ts`),
  `create-user`, `daily-backup`, `db-verify`, `fetch-archive`, `ops` (`sh -c` with the data volume).
  They share `api.env` and the `erpkae-data` volume.
- **Litestream**: sync interval ~1 s (RPO well under a minute), snapshot interval 24 h, snapshot
  retention 720 h (30 days), S3 path-style against the R2 endpoint, prefix `LITESTREAM_PATH`.
  Optional `LITESTREAM_HEARTBEAT_URL` is pinged every 5 minutes; empty disables it.
- **Daily backup** (`erpkae-backup.timer` → `deploy/scripts/daily-backup.sh` → `daily-backup` job):
  1. `VACUUM INTO` local backup in `/data/backups` with integrity/foreign-key/row-count checks,
     `.sha256`, retention (7 daily + 12 monthly).
  2. Uploads `<file>.db` and `<file>.db.sha256` to `s3://<bucket>/<BACKUP_PREFIX>/` and compares
     stored size with local size. Archives are uncompressed `.db` files (no gzip; the database is
     small and the archive stays directly verifiable).
  3. Restores the Litestream replica into a temporary file and runs the full `verify-db` checks on
     it — proving the continuous replica is usable, not just present.
  4. Pings `BACKUP_PING_URL`; on any error calls `<url>/fail`, prints a JSON error and exits non-zero.

## 4. Restore and disaster recovery

Run everything as `deploy` from `/opt/erpkae/app`. `restore.sh` stops `api` first, keeps the current
database and Litestream state under `/data/evidence/`, verifies the new copy before swapping, and
starts the stack only when verification and startup succeed. If verification fails the API stays
stopped and the evidence is kept.

```bash
# newest state from the current Litestream replica (same replication lineage)
deploy/scripts/restore.sh --latest

# list available restore points / preview a point-in-time restore (nothing is changed)
deploy/scripts/compose.sh run --rm --no-deps ops \
  'litestream ltx -config /etc/litestream.yml -level all /data/erpkae.db'
deploy/scripts/restore.sh --timestamp 2026-12-29T02:00:00Z --new-prefix erpkae-restored-20261229 --dry-run

# restore to an older point in time; writes a fresh replica lineage under the new prefix
deploy/scripts/restore.sh --timestamp 2026-12-29T02:00:00Z --new-prefix erpkae-restored-20261229

# restore from a daily archive (list/download from the bucket first, then restore)
deploy/scripts/compose.sh run --rm --no-deps fetch-archive --list
deploy/scripts/compose.sh run --rm --no-deps fetch-archive erpkae-daily/erpkae-20261229-021500.db
deploy/scripts/restore.sh --archive /data/import/erpkae-20261229-021500.db --new-prefix erpkae-restored-20261229

# verify a database file (inside the volume, or a file on the host bind-mounted read-only)
deploy/scripts/db-verify.sh /data/evidence/erpkae.before-restore-20261229-020000.db
deploy/scripts/db-verify.sh /var/backups/erpkae/erpkae-20261229-021500.db
```

Why `--new-prefix` is required for `--timestamp` and `--archive`: a restore to the latest state is
identical to the replica head, so Litestream can continue the same lineage (it fetches the remote
head as its anchor after a fresh-volume or `--latest` restore). A restore to an older state
diverges from the replica; continuing on the same prefix would mix two histories. `restore.sh`
therefore rewrites `LITESTREAM_PATH` in `api.env` to the new prefix before starting the API, the
first sync uploads a fresh snapshot there, and the old prefix remains untouched as evidence.
`backup-verify.yml` gets the replica prefix from the repository variable `LITESTREAM_PATH` (default
`erpkae`): after a restore that switches the prefix, update that repository variable too (or set it
to the new prefix), otherwise the weekly drill keeps checking the old, frozen lineage while the
server's `daily-backup` already follows `api.env` automatically.

**Full VPS loss (fresh host):** provision the host as in §1 with the same `/opt/erpkae/etc/.env`
(same tunnel token) and `api.env` (same R2 token and current `LITESTREAM_PATH`), make sure the old
host is offline, run `deploy/scripts/compose.sh up -d --wait`. The empty volume triggers Litestream's
restore from the bucket and the API becomes healthy with the latest data. Then run `smoke.sh`,
verify an admin login and a recent record, and note the recovery time. RTO target < 1 hour.

**After any restore:** run `smoke.sh`, sign in, spot-check recent records, and write the incident
note (cause, data-loss window, restore point, follow-up actions — see `docs/runbook.md`). Old
prefixes and `/data/evidence` are never cleaned up automatically. Never run `docker compose down -v`
in production: it deletes the `erpkae-data` volume.

## 5. Releases, rollback and GitHub Actions

`deploy/scripts/release.sh` is the on-VPS release driver:

```bash
deploy/scripts/release.sh deploy ghcr.io/project-computer/erpkae-api:sha-<short>
deploy/scripts/release.sh rollback
```

- `deploy <image>`: records the current `API_IMAGE` in `/opt/erpkae/etc/.previous_api_image`, writes
  the new tag to `.env`, `compose pull api`, stops `api`, runs `migrate` in a one-off container,
  then `compose up -d --wait`. If the pull fails the running API is untouched. If migrations or
  startup/health fail, the previous image is restored and started automatically.
- `rollback`: puts the recorded previous image back and starts it (`up -d --wait`). Used by the
  deploy workflow when the public smoke test fails after a deploy.
- Migrations are forward-only and must stay expand-only so the previous image can run on the newer
  schema. Never edit an applied migration. Keep the last few images on disk (`docker image prune` is
  fine; do not remove recent `sha-*` tags). Only one `api` container may run Litestream against the
  volume at a time.

### `.github/workflows/deploy-api.yml`

Manual `workflow_dispatch` from `main` only for now (the push trigger on `apps/api/**`/`deploy/**`
is commented out in the workflow until the VPS and `production` environment exist; uncomment it to
deploy automatically on push):

1. **Build** — builds `apps/api/Dockerfile` with `APP_COMMIT=<full sha>` and pushes
   `ghcr.io/<owner>/erpkae-api:sha-<short sha>` to GHCR using `GITHUB_TOKEN` (the job needs
   `packages: write`, already set).
2. **Deploy** (`environment: production`) — validates configuration, opens SSH with the deploy key,
   updates `/opt/erpkae/app` to `origin/main`, and runs `release.sh deploy <image>`.
3. **Smoke** — runs `deploy/scripts/smoke.sh <API_BASE_URL> <WEB_BASE_URL>` from the runner with
   `SMOKE_USERNAME`, `SMOKE_PASSWORD` and `SMOKE_ORIGIN=WEB_BASE_URL` (checks `/health`,
   `demo:false`, security headers, cookie login/logout with the allowed Origin, `/api/projects`
   `no-store`, and the Pages HTML + headers).
4. **Rollback on failed smoke** — runs `release.sh rollback` and smokes the public endpoints again;
   the workflow run stays failed so the owner is notified.

GitHub configuration (Settings → Environments → `production` unless noted):

| Kind | Name | Value |
| --- | --- | --- |
| Variable | `API_BASE_URL` | `https://api.<domain>` |
| Variable | `WEB_BASE_URL` | `https://app.<domain>` |
| Variable (optional) | `DEPLOY_APP_DIR` | `/opt/erpkae/app` (default) |
| Variable (optional) | `DEPLOY_ETC_DIR` | `/opt/erpkae/etc` (default) |
| Secret | `DEPLOY_HOST` | VPS hostname or IP |
| Secret | `DEPLOY_USER` | `deploy` |
| Secret | `DEPLOY_SSH_KEY` | private key of a dedicated deploy keypair; its public key goes into `/home/deploy/.ssh/authorized_keys` |
| Secret | `DEPLOY_KNOWN_HOSTS` | `ssh-keyscan -t ed25519 <host>` output (pin the host key) |
| Secret | `SMOKE_USERNAME` / `SMOKE_PASSWORD` | dedicated limited account (role `engineer` or `office`), also stored in the password manager |

Repository-level configuration for the scheduled restore drill (not environment-scoped, so the
weekly schedule is never blocked by environment reviewers):

| Kind | Name | Value |
| --- | --- | --- |
| Variable | `LITESTREAM_BUCKET`, `LITESTREAM_ENDPOINT` | same R2 bucket and S3 endpoint as `api.env` |
| Variable (optional) | `LITESTREAM_REGION`, `LITESTREAM_PATH`, `BACKUP_PREFIX` | defaults `auto`, `erpkae`, `erpkae-daily` |
| Secret | `LITESTREAM_ACCESS_KEY_ID`, `LITESTREAM_SECRET_ACCESS_KEY` | R2 token (same as server; a read-only token for this bucket also works) |

**First-time order:** run `Deploy API` manually from `main` once the environment is configured; the
`build` job publishes the image even if the deploy job then fails validation. On the VPS set
`API_IMAGE` to that tag, `compose.sh up -d --wait`, create the admin and the dedicated smoke account,
add the GitHub environment variables/secrets, and run the workflow with `workflow_dispatch` again.
Pages must already serve `WEB_BASE_URL`; otherwise the web part of the smoke test fails and triggers
a rollback.

### `.github/workflows/backup-verify.yml`

Manual `workflow_dispatch` only for now; once R2 backups are running, uncomment the weekly schedule
(Mondays 03:30 UTC, after the 19:15 UTC daily backup). It restores the latest Litestream replica
into a temp directory and runs `verify-db`; boots the API on that restored copy with
`NODE_ENV=production` and runs the unauthenticated `smoke.sh` checks against it; downloads the newest
daily archive, checks its `.sha256`, fails if it is older than 36 hours, and runs `verify-db` on it.
Scheduled failures surface through GitHub's scheduled workflow notifications.

Branch protection on `main` is enabled (Settings → Branches): a pull request is required, the checks
`API · typecheck + tests`, `Web · design check, typecheck + build` and
`API image · docker build (no push)` from `.github/workflows/ci.yml` must pass on an up-to-date
branch, force pushes and deletions are blocked, and the rule is enforced for admins.

### Manual release (fallback)

```bash
# publish/build the image elsewhere, then on the VPS:
deploy/scripts/release.sh deploy ghcr.io/project-computer/erpkae-api:sha-<short>
deploy/scripts/smoke.sh https://api.<domain> https://app.<domain>
# on smoke failure:
deploy/scripts/release.sh rollback
```

## 6. Verified locally vs. still needs real providers

Exercised with Docker (Linux containers), the real `deploy/compose.yaml` and the scripts in this
directory, using an S3-compatible endpoint (rclone `serve s3`) in place of R2 and a syntactically
valid dummy tunnel token:

- fresh start → migrations applied, no demo users, `/health` `demo:false`; first admin via
  `create-user`; data survives `docker restart`; `docker compose stop api` exits 0 in < 1 s with a
  Litestream shutdown sync.
- Litestream replication with the real `litestream.yml` (env expansion, `LITESTREAM_PATH` default,
  empty heartbeat URL); wiping the volume restores the latest replica and the data is intact.
- `daily-backup.sh`: local backup, archive + checksum upload, replica restore verification.
- `restore.sh`: `--latest`; `--timestamp` + `--new-prefix` (old state restored, marker written after
  the timestamp absent, new prefix populated, old prefixes kept); `--archive` with checksum; bad
  checksum aborts with the API left stopped; failed restore leaves data untouched after restart.
- `db-verify.sh` (volume and host bind-mount paths, good and broken files), `fetch-archive`
  (`--list`, download, size check, wrong prefix/missing key errors), `smoke.sh` (API checks, cookie
  login/logout, origin rejection, wrong password; web header checks against a mock server).
- `release.sh`: `deploy` switched the healthy container to the new tag with data intact; `rollback`
  returned to the previous tag; a deploy whose image failed migrations restored the previous image
  automatically and exited 1; a simulated pull failure left the running API untouched and exited 1
  (local image tags were used with a local pull shim because GHCR is not reachable unpushed).

Not yet verified here — needs the real accounts in `docs/production-plan.md` §13:

- Real Cloudflare R2 (credentials, bucket, lifecycle), real Tunnel token and DNS routing.
- Cloudflare Pages build with `VITE_API_BASE_URL`, custom domain, and production `_headers`/
  `_redirects` behavior.
- `.github/workflows/deploy-api.yml` and `.github/workflows/backup-verify.yml` against real GHCR,
  SSH, VPS, R2 and public endpoints (the YAML is syntactically valid but has not run end to end),
  the systemd timer on Ubuntu, branch protection, and the external uptime / dead-man monitors.
