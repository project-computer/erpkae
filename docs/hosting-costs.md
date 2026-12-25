# Hosting & Running Costs (Draft)

> **Status:** Draft for review. Prices are approximate market ranges as of 2026 and change by provider, region, exchange rate, and promotions. Verify current pricing before purchasing.
>
> **Date:** 2026-12-25
> **Scope:** Infrastructure and recurring services only. Development labor is excluded because the application is built by the owner with AI assistance. Architecture follows `docs/production-plan.md`.

## 1. Short answer

For the recommended setup — Cloudflare Pages + one small VPS + SQLite + Litestream → Cloudflare R2 — expect roughly:

| Period | Estimated cost |
| --- | --- |
| Monthly | **US$5–10** (about ฿200–450) |
| Annual | **US$60–120** (about ฿2,400–5,400) |
| Domain (extra) | **US$10–15/year** for `.com`; `.th` may cost more |

For 5–30 internal users with low traffic, the VPS is essentially the only meaningful monthly line item. Bandwidth, storage, and backups are negligible at this data size.

## 2. Recommended setup breakdown

| Item | Service | Estimated monthly cost | Notes |
| --- | --- | --- | --- |
| Frontend hosting | Cloudflare Pages | **$0** | Free plan covers static SPA bandwidth and builds for internal use |
| Backend server | Small VPS, Singapore (1–2 vCPU, 1–2 GB RAM, 20–40 GB SSD) | **$4–10** | Runs Bun API, SQLite, Litestream, and cloudflared |
| Database storage | SQLite on VPS volume | **$0** extra | Included in VPS disk; tiny ERP database |
| Backups | Cloudflare R2 | **~$0** | Free tier covers small continuous replica + daily archives |
| DNS, TLS, Tunnel | Cloudflare | **$0** | Tunnel and DNS are free; TLS at edge |
| CI/CD | GitHub Actions + GHCR | **$0** | Usually within free minutes/storage for a small private repo |
| Uptime/backup monitoring | UptimeRobot / Healthchecks.io free tier | **$0** | Enough for one API + one web check |
| Domain | `.com` | **~$1–1.25/month** | Usually $10–15/year; `.th` pricing differs |
| **Total** | | **~$5–10/month + domain** | Realistic first-year total: **~$70–135** |

Currency note: Thai baht figures use a rough conversion and will move with the exchange rate. Providers bill in USD/EUR, so card foreign-transaction fees and VAT may apply.

## 3. Why it stays cheap

- **Frontend is static.** Cloudflare Pages serves the React build from its CDN; there is no frontend server to pay for.
- **One API process is enough.** Bun + Elysia + SQLite uses very little CPU/RAM at this scale.
- **SQLite has no server license or hosted instance fee.** The database is a file on the VPS disk.
- **Backups are small.** A construction ERP database with projects, inventory, requisitions, and sessions will likely be a few MB, not GB. R2's free tier is far more than enough.
- **Cloudflare handles TLS and hides the origin.** No paid load balancer or certificate management is needed.
- **CI is occasional.** A few deploys per week use a small fraction of GitHub's free Actions minutes.

## 4. Cost by growth stage

| Stage | Likely setup | Estimated monthly cost |
| --- | --- | --- |
| 5–30 internal users, low traffic | Current recommended plan | **$5–10** |
| 50–200 users, moderate writes | Larger VPS (2–4 GB) or managed database | **$15–35** |
| Need high availability / 24×7 SLA | Two API instances + managed Postgres + load balancing | **$40–100+** |
| Multi-tenant SaaS / public customers | Managed database, multiple regions, observability, paid WAF | **$100+** |

Do not move to managed Postgres or multiple instances before a growth trigger in `production-plan.md` is met. At this scale, the extra cost buys reliability you may not need yet.

## 5. Near-zero-cost alternatives

| Option | Cost | Trade-off |
| --- | --- | --- |
| Oracle Cloud Always Free | **$0** | Generous ARM instance, but no SLA, capacity availability varies, and idle free-tier instances can be reclaimed. Not recommended as the only home for business-critical data. |
| Cloudflare Workers + D1 | **$0–5** | Very cheap, but requires rewriting the current Bun/SQLite backend and adapting to D1's transaction/limit model. |
| Home mini PC / NAS + Cloudflare Tunnel | Electricity only, roughly **฿50–150/month** | No high availability; power, network, hardware failure, and physical security are your responsibility. Fine for a lab, not for the only production copy. |
| Managed PaaS + managed Postgres | **$25–40+/month** | Less server maintenance and easier scaling, but materially more than the VPS plan and still needs migration work. |

For a business system, the recommended $5–10/month plan is a better trade-off than free-tier hosting: the cost is small, while backups and a stable origin reduce real operational risk.

## 6. Optional costs that are easy to forget

| Item | Typical cost | Needed? |
| --- | --- | --- |
| Custom email on the domain (Google Workspace / Zoho / etc.) | $1–6/user/month | Optional; only if staff need company email |
| Transactional email/SMS/LINE notifications | Free tier, then a few dollars | Optional; app can use web/email alerts initially |
| Cloudflare paid plan for advanced WAF/rate limiting | $20–25+/month | Not required at launch; app-level login rate limiting is mandatory regardless |
| Extra backup retention or off-site copy | Usually still pennies at this DB size | Optional; R2 free tier likely covers 30–90 days |
| Log shipping / monitoring SaaS | $0 at low volume | Optional; start with free tiers |
| Google Play developer account | ~$25 one-time | Only if publishing the Android app |
| Apple Developer Program | ~$99/year | Only if publishing the iOS app |
| Expo EAS builds/cloud | Free tier/credits, then usage-based | Optional if building locally; not hosting |
| VAT / payment fees | Depends on provider/card | Budget a small buffer |

## 7. How to keep the bill predictable

- Start with a **1–2 GB VPS** and upgrade only when memory or CPU is actually constrained.
- Use **annual billing** if the provider offers a discount and the business is confident it will run for a year.
- Keep **R2 private and scoped**; do not enable public access or expensive egress-heavy features.
- Set **billing alerts** in Cloudflare and with the VPS provider; use a dedicated card if possible.
- Avoid auto-scaling groups, managed Kubernetes, and multiple regions until usage justifies them.
- Use free tiers for CI, uptime checks, and monitoring; do not pay for observability before there is something to observe.
- Do **not** cut backups to save money. R2 is effectively free at this size.
- Review the bill monthly for the first three months, then quarterly.

## 8. Budget recommendation

| Item | Budget |
| --- | --- |
| Monthly infrastructure cap for launch | **US$10/month** |
| Expected actual spend | **US$5–8/month** |
| Domain | **US$10–15/year** |
| Contingency for email/monitoring/taxes | **US$5–10/month** |
| First-year total budget | **~US$100–200** |

If the actual bill exceeds the cap without a traffic or feature change, treat it as an incident: check for an oversized VPS, unexpected egress, paid Cloudflare features, or orphaned resources.
