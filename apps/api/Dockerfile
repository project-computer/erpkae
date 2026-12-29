# syntax=docker/dockerfile:1
#
# API runtime image: Bun + the API sources + Litestream.
# Build from the repository root:
#   docker build -f apps/api/Dockerfile --build-arg APP_COMMIT=$(git rev-parse --short HEAD) -t erpkae-api:dev .
#
# Only one container replicates the database (the api service). One-off containers
# (migrations, create-user, backup, restore) override the entrypoint.

ARG BUN_VERSION=1.5.0
ARG LITESTREAM_VERSION=0.5.21

# --- 1. Production node_modules from the pnpm lockfile -------------------------
FROM node:24-bookworm-slim AS deps
RUN npm install -g pnpm@12.31.0
WORKDIR /repo
# The workspace manifests must be present so pnpm can verify the frozen lockfile.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/mobile/package.json apps/mobile/package.json
COPY packages/design-tokens/package.json packages/design-tokens/package.json
RUN pnpm install --frozen-lockfile --prod --filter @erpkae/api...

# --- 2. Litestream binary ------------------------------------------------------
FROM debian:13-slim AS litestream
ARG LITESTREAM_VERSION
ARG TARGETARCH
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*
RUN arch="${TARGETARCH:-amd64}"; case "$arch" in \
      amd64) ls_arch=x86_64 ;; \
      arm64) ls_arch=arm64 ;; \
      *) echo "unsupported architecture: $arch" >&2; exit 1 ;; \
    esac \
 && curl -fsSL "https://github.com/benbjohnson/litestream/releases/download/v${LITESTREAM_VERSION}/litestream-${LITESTREAM_VERSION}-linux-${ls_arch}.tar.gz" -o /tmp/litestream.tgz \
 && tar -xzf /tmp/litestream.tgz -C /tmp litestream \
 && install -m 0755 /tmp/litestream /usr/local/bin/litestream \
 && rm -f /tmp/litestream.tgz /tmp/litestream

# --- 3. Runtime ----------------------------------------------------------------
FROM oven/bun:${BUN_VERSION}-slim AS runtime
ARG APP_COMMIT=""
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    DATABASE_PATH=/data/erpkae.db \
    LITESTREAM_CONFIG=/etc/litestream.yml \
    APP_COMMIT=${APP_COMMIT}
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /data /app/apps/api \
 && chown -R bun:bun /data /app
COPY --from=litestream /usr/local/bin/litestream /usr/local/bin/litestream
COPY --from=deps /repo/node_modules /app/node_modules
# pnpm links each package into its app's node_modules (elysia -> ../../../node_modules/.pnpm/...).
COPY --from=deps /repo/apps/api/node_modules /app/apps/api/node_modules
COPY apps/api/package.json /app/apps/api/package.json
COPY apps/api/src /app/apps/api/src
COPY apps/api/scripts /app/apps/api/scripts
COPY apps/api/migrations /app/apps/api/migrations
COPY apps/api/litestream.yml /etc/litestream.yml
COPY apps/api/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 0755 /usr/local/bin/docker-entrypoint.sh
WORKDIR /app/apps/api
USER bun:bun
EXPOSE 3000
VOLUME ["/data"]
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
