# KinZo Care — Deployment Guide

## Why this app needs a persistent container, not serverless

Two things in this codebase assume a single, continuously-running Node process:

- `lib/rate-limit.ts` — an in-memory `Map` for rate limiting. Correct for one
  container; would silently under-count across multiple serverless
  invocations or replicas.
- `lib/watchdog.ts` — a `setInterval` that checks in-progress rides every
  60 seconds, started once via `instrumentation.ts`. Serverless platforms
  (Vercel included) spin functions down between requests, so this would
  simply stop running.

This rules out Vercel and similar serverless-first platforms for this app
as it stands today. (See `lib/rate-limit.ts` and `lib/watchdog.ts` for the
documented upgrade path — Redis and a dedicated worker — if that ever needs
to change.)

## Recommended: Render (Railway is an equally good alternative)

Both are managed-container platforms: git-push deploys, a managed Postgres
add-on, and no server patching. Either works with the existing
`Dockerfile`/`docker-compose.yml` as-is — no code changes needed, only
environment configuration. Rough cost at this scale: $15–25/month.

### Steps (Render)

1. **Create a Postgres instance** (Render's managed Postgres, or Neon/Supabase
   if you'd rather keep the database provider separate from the app host).
   Copy the connection string it gives you.
2. **Create a Web Service** from this repo, pointing at the root
   `Dockerfile`. Render builds and runs the existing multi-stage Docker
   image directly.
3. **Set environment variables** (see checklist below) in the service's
   dashboard — never commit these.
4. **Health check path**: set it to `/api/health` (added in this pass —
   see `app/api/health/route.ts`). It checks Postgres connectivity, not
   just process liveness, so Render won't route traffic to a container
   whose database connection is broken.
5. **Custom domain + HTTPS**: add the domain in the dashboard; Render
   provisions and renews the certificate automatically. Once live, update
   `NEXT_PUBLIC_APP_URL` and `NEXTAUTH_URL` to the real domain (WhatsApp
   links and Google OAuth redirects are built from these).
6. Deploys happen on every push to the branch you connect — `entrypoint.sh`
   already runs `prisma migrate deploy` on container start, so schema
   migrations apply automatically.

### Environment variable checklist

```
DATABASE_URL          # from the managed Postgres instance
POSTGRES_PASSWORD      # only needed if self-hosting Postgres via docker-compose
ADMIN_PASSWORD         # a real, unique password — see lib/env.ts, this now fails
                       # closed in production if unset, rather than using the
                       # documented dev default
SESSION_SECRET         # openssl rand -hex 32
NEXTAUTH_SECRET        # openssl rand -hex 32 (different from SESSION_SECRET)
NEXTAUTH_URL           # your real domain, e.g. https://kinzocare.in
NEXT_PUBLIC_APP_URL    # same real domain — used to build WhatsApp/tracking links
GOOGLE_CLIENT_ID       # from Google Cloud Console OAuth credentials
GOOGLE_CLIENT_SECRET
ADMIN_ALERT_PHONE      # WhatsApp number for automatic emergency alerts
TWILIO_ACCOUNT_SID     # rotate before using — see UPGRADE.md's warning that
TWILIO_AUTH_TOKEN      # the previous values were exposed in a shared zip
TWILIO_WHATSAPP_FROM
```

### Handling a traffic spike (launch day, press coverage, an ad campaign)

Load tested locally against a real production build (not dev mode): a single
instance sustained several thousand requests/sec against a database-backed
endpoint with no errors, and only started showing a small tail of timeouts
(under 0.2% of requests, no crashes, no data loss) once concurrency reached
roughly 1,000 simultaneous in-flight requests, on a laptop sharing CPU with
everything else running on it. A cloud instance with dedicated resources
should comfortably do better than that ceiling.

If you expect a real spike and want more headroom, in order of effort:

1. **Bump the instance size** (more CPU/RAM on the same single container).
   Zero code changes — this app runs as one process either way, so a bigger
   box directly raises the ceiling. This is the first and easiest lever.
2. **Tune the database connection pool explicitly** via `DATABASE_URL` query
   params, e.g. `?connection_limit=40&pool_timeout=20` — keeps the pool size
   predictable instead of relying on Prisma's CPU-count-based default, and
   fails a stuck request after 20s with a clean error instead of hanging
   indefinitely. Match `connection_limit` to your managed Postgres plan's
   actual connection limit, leaving headroom for other clients (migrations,
   Prisma Studio, etc).
3. **Running more than one app instance (real horizontal scaling)** is a
   bigger step: `lib/rate-limit.ts` and `lib/watchdog.ts` currently assume a
   single process (see the `ponytail:` comments in each file for exactly
   what breaks and the documented upgrade path — Redis for the rate limiter,
   a dedicated worker or DB lock for the watchdog). Do not add replicas on
   the hosting dashboard without doing this first, or the rate limiter
   undercounts and the emergency watchdog double-alerts.

For a single specific known spike (a launch day, a press mention), step 1
alone is normally enough and needs no code changes.

### Uptime monitoring

Point an external monitor (UptimeRobot, Better Stack, or similar) at
`https://<your-domain>/api/health` on a 1–5 minute interval. Because the
health check queries Postgres, this also catches "app is up but database
connection is broken" — a class of failure a simple TCP ping would miss.

### Error tracking

Not wired up yet. Recommended: Sentry's Next.js SDK
(`@sentry/nextjs`) — it hooks into both the App Router server/client
boundaries and `middleware.ts` with minimal setup. Given the volume of
routes already using the structured `lib/logger.ts` logger, Sentry would
mainly add stack traces and alerting on top of what's already being
logged, not replace it.

### Backups

Render's managed Postgres includes automatic daily backups with a
retention window depending on plan tier — confirm the retention period
matches your comfort level before launch. If self-hosting Postgres via
`docker-compose.yml` instead, you're responsible for your own backup
strategy (e.g. a scheduled `pg_dump` to object storage); the named volume
`kinzo-pgdata` alone only protects against container restarts, not
disk/host failure.

## Go-live checklist

Config and secrets:

- [ ] `ADMIN_PASSWORD` set to a real, unique value (not the old documented default)
- [ ] `SESSION_SECRET` and `NEXTAUTH_SECRET` generated fresh (`openssl rand -hex 32` each, different values)
- [ ] `POSTGRES_PASSWORD` / `DATABASE_URL` point at the real production database
- [ ] `NEXT_PUBLIC_APP_URL` and `NEXTAUTH_URL` set to the real domain
- [ ] `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` set, with the production domain's OAuth redirect URI added in Google Cloud Console
- [ ] Twilio credentials rotated — the previous ones were exposed in a shared zip (see `UPGRADE.md`) — and `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_WHATSAPP_FROM` set to the rotated values
- [ ] `ADMIN_ALERT_PHONE` set to the number that should receive automatic emergency alerts
- [ ] `.env.local` confirmed not committed (already gitignored — double-check before the first push if this repo is freshly initialized)

Infrastructure:

- [x] Deployment path verified end-to-end: `docker build` with zero env vars
      configured (a fresh checkout's first build, before secrets are set in
      the hosting dashboard) — confirmed it builds and, once run with real
      env vars, migrates/boots/serves/health-checks cleanly. Also confirmed
      the app fails closed (clean error, no crash) rather than accepting a
      default admin password if `ADMIN_PASSWORD` is left unset at runtime.
- [ ] Hosting provider deployed per `DEPLOYMENT.md` (Render/Railway/etc.), pointed at this repo
- [ ] Health check configured against `/api/health`
- [ ] Uptime monitor configured against the same endpoint
- [ ] Postgres backup retention confirmed (managed) or a backup job set up (self-hosted)
- [ ] Custom domain + HTTPS verified working
- [ ] CI workflow (`.github/workflows/ci.yml`) passing on the deploy branch; branch protection requiring it enabled once this repo has a GitHub remote

Content and compliance:

- [ ] Privacy policy and terms of service reviewed by an actual legal advisor — the current text (`app/(public)/privacy`, `app/(public)/terms`) hasn't had one and shouldn't be treated as legally vetted just because it reads plausibly
- [ ] Contact details (`+91 94920 62113`, `care@healthconnectors.in`) confirmed still current
- [ ] `sitemap.xml` / `robots.txt` re-checked once `NEXT_PUBLIC_APP_URL` is the final domain (both already derive from it automatically — see `app/sitemap.ts`, `app/robots.ts`)

Not done in this pass, tracked for later (see `lib/rate-limit.ts` and `lib/watchdog.ts` for the in-code notes):

- [ ] Redis-backed rate limiting — only needed if running more than one app replica
- [ ] Dedicated watchdog worker or DB-level lock — same trigger condition
- [ ] Sentry (or equivalent) error tracking
- [ ] Playwright E2E wired into CI (needs a running app + seeded DB, not just `npm ci`)
