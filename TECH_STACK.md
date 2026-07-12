# KinZo Care — Tech Stack & Deployment Reference

One place to see what runs each feature and how to deploy the whole thing.
For the detailed hosting rationale and go-live checklist, see `DEPLOYMENT.md`.
For historical "what changed" notes, see `UPGRADE.md`.

## Core stack

| Layer | Technology | Why |
|---|---|---|
| Framework | Next.js 14 (App Router) | Single codebase for marketing site, admin panel, and API routes |
| Language | TypeScript (strict mode) | Catches type errors before runtime |
| Database | PostgreSQL 16 | Relational data (bookings, connectors, incidents) with real constraints |
| ORM | Prisma | Type-safe queries + versioned migrations (`prisma/migrations/`) |
| Auth (customers) | NextAuth (Google sign-in) | Account sign-in for `/account`; guest booking still works without it |
| Auth (admin) | Custom HMAC session cookie (`lib/auth.ts`) | Single shared admin password, not a multi-user system — see below |
| Styling | Tailwind CSS | Utility classes, design tokens as CSS variables in `globals.css` |
| Animation | Framer Motion | Page transitions, `prefers-reduced-motion` respected |
| Validation | Zod (`lib/validation.ts`) | Every API input (phone, dates, enums) validated at the boundary |
| Messaging | Twilio WhatsApp API (`lib/whatsapp.ts`) | OTP, tracking links, emergency alerts sent over WhatsApp |
| Testing | Vitest (unit) + Playwright (E2E) | See Testing section below |
| Containerization | Docker (multi-stage) + docker-compose | Same image runs locally and in production |
| CI | GitHub Actions (`.github/workflows/ci.yml`) | Lint, typecheck, build, migration-drift check, tests on every push |

## Feature → implementation map

| Feature | Where | Built with |
|---|---|---|
| Public booking form | `app/(public)/book/page.tsx` → `POST /api/public/bookings` | Zod validation, rate limit (5/hour/IP), honeypot field against bots |
| Admin login | `app/admin/page.tsx` → `POST /api/admin/session` | HMAC-signed session cookie (`lib/auth.ts`), rate limited 5 attempts/15min/IP, constant-time password compare |
| Admin dashboard (8 tabs) | `app/admin/page.tsx` + `app/admin/_components/*` | React state, `useAdminFetch` shared hook, KPIs from `/api/kpis` |
| Connector CRUD | `/api/connectors`, `/api/connectors/[id]` | Zod schema validation on create/update, CSV export |
| OTP-gated visit start | `app/track/[ref]/page.tsx` → `/api/verify-otp` | 6-digit OTP, crypto-random, timing-safe compare, keyed to a secret connector token (not the guessable booking ref), 5-attempt lockout |
| GPS-enforced live tracking | `/api/checkpoints`, `/api/tracking` | Server rejects checkpoint updates (HTTP 428) unless a location ping arrived in the last 5 minutes |
| Automatic emergency watchdog | `lib/watchdog.ts` (started in `instrumentation.ts`) | `setInterval` every 60s; if a ride's signal is silent 4+ minutes, opens an Incident and WhatsApp-alerts admin + family automatically |
| Family tracking link | `app/family/[token]/page.tsx` → `/api/booking-by-family-token` | Secret token in URL, expires 48h after completion (HTTP 410 + friendly expired screen) |
| Post-visit feedback | `/api/feedback` | 5-star + comment, once per booking, only within the 48h family-link window |
| Incident reporting | `/api/incidents` | Connectors (GPS-tagged), families, and admin can all raise one; single Incident table drives the Emergency tab |
| Customer accounts | `app/(public)/account/page.tsx`, NextAuth + Prisma adapter | Google OAuth; guest bookings are never auto-linked to an account without phone verification (DPDP-aware) |
| Admin audit trail | `Activity` table, written from every mutating route | Structured log of who did what, shown in the Dashboard/Reports tabs |
| CSV exports | `/api/bookings/export`, `/api/connectors/export`, `/api/contact/export` | One shared CSV builder (`lib/csv.ts`) |
| Site-wide security headers | `middleware.ts` + `lib/csp.ts` | Content-Security-Policy (environment-aware: blocks `unsafe-eval` in production), HSTS, default-deny gate on every `/api/*` route except an explicit public allowlist |
| Health check | `app/api/health/route.ts` | Checks actual Postgres connectivity, not just process liveness — used by the hosting provider and uptime monitor |
| Fail-closed secrets | `lib/env.ts`, `lib/auth.ts`, `middleware.ts` | `ADMIN_PASSWORD`/`SESSION_SECRET` have no usable default in production — the app refuses to serve rather than fall back to a known password |

## Testing

| Type | Tool | Covers |
|---|---|---|
| Unit | Vitest (`npm test`) | `lib/validation.ts`, `lib/dates.ts`, `lib/csv.ts`, `lib/env.ts` — 28 tests |
| E2E | Playwright (`npx playwright test`) | Homepage load + no console errors, guest booking (happy path + validation), admin login (wrong/correct password) — 6 tests |
| CI gate | GitHub Actions | Lint, `tsc --noEmit`, `next build`, Prisma migration-drift check, then the suites above, on every push |

E2E needs a running app against a seeded database (see "Run it locally" below) — it's not fully self-starting because the app needs real Postgres + seed data, not a mock.

---

## Run it locally

```bash
npm install
npx prisma generate
cp .env.example .env.local        # fill in real values, see comments in that file

docker compose up -d db           # Postgres only, bound to 127.0.0.1
npx prisma migrate deploy
npm run db:seed                   # optional demo data, safe to re-run
npm run dev
```

Open http://localhost:3000. Admin panel: http://localhost:3000/admin, password = your `ADMIN_PASSWORD`.

---

## Deployment steps (production)

The app **must** run as a persistent, always-on container — not serverless (Vercel, Lambda, etc.) — because two features assume a single continuously-running process:

- `lib/rate-limit.ts` — in-memory rate limiter, would under-count across replicas/invocations
- `lib/watchdog.ts` — a `setInterval` loop that must never stop between requests

**Recommended host: Render** (Railway is an equally good alternative). Both are managed-container platforms — no server patching, git-push deploys, managed Postgres add-on. The existing `Dockerfile`/`docker-compose.yml` work as-is.

### Step-by-step

1. **Provision Postgres** — Render's managed Postgres (or Neon/Supabase). Copy the connection string.
2. **Create a Web Service** pointed at this repo's root `Dockerfile`. The host builds and runs the existing multi-stage image directly — no code changes needed.
3. **Set environment variables** in the host's dashboard (see checklist below). Never commit these to git.
4. **Set the health check path** to `/api/health` — it verifies real Postgres connectivity, so the host won't route traffic to a container whose DB connection is broken.
5. **Add the custom domain + HTTPS** in the dashboard (auto-provisioned certificate). Once live, update `NEXT_PUBLIC_APP_URL` and `NEXTAUTH_URL` to the real domain — WhatsApp links and Google OAuth redirects are built from these.
6. **Deploy** — pushing to the connected branch triggers a build. `entrypoint.sh` runs `prisma migrate deploy` automatically on container start, so schema migrations apply themselves; you never run migrations by hand in production.
7. **Point an uptime monitor** (UptimeRobot, Better Stack, etc.) at `https://<domain>/api/health` on a 1–5 min interval.

### Environment variables required

```
DATABASE_URL          # from the managed Postgres instance
ADMIN_PASSWORD         # a real, unique value — the app refuses to start without this in production
SESSION_SECRET         # openssl rand -hex 32
NEXTAUTH_SECRET        # openssl rand -hex 32 (different value from SESSION_SECRET)
NEXTAUTH_URL           # your real domain, e.g. https://kinzocare.in
NEXT_PUBLIC_APP_URL    # same real domain
GOOGLE_CLIENT_ID       # Google Cloud Console OAuth credentials
GOOGLE_CLIENT_SECRET
ADMIN_ALERT_PHONE      # WhatsApp number for automatic emergency alerts
TWILIO_ACCOUNT_SID     # rotate before using — old ones were exposed in a shared zip, see UPGRADE.md
TWILIO_AUTH_TOKEN
TWILIO_WHATSAPP_FROM
```

### Verified deployment-safety findings (already fixed, see git log)

- **Docker build with zero env vars configured now succeeds.** It previously failed, because `next build`'s static analysis imports every route module — including the fail-closed secret check — before any real request or env var exists. Fixed by making secret reads lazy (evaluated on first request, not at build time). This matters because a new team's first build, before secrets are set in the dashboard, is exactly this scenario.
- **Fails closed at runtime, not silently.** If `ADMIN_PASSWORD`/`SESSION_SECRET` are left unset in production, the app returns a clean error rather than crashing or accepting a default password.
- Full deployment path tested end-to-end via the real Docker image: migrations apply on boot, health check passes, admin login works, no CSP/console errors on page render.

See `DEPLOYMENT.md` for the complete go-live checklist (secrets, infrastructure, legal/content).
