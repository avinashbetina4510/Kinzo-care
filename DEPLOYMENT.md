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
