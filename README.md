# KinZo Care — Website

**Connecting Care. Simplifying Healthcare.**

A booking-to-completion platform: public booking → admin assigns a
connector → OTP-gated visit start → GPS-enforced live tracking with an
automatic emergency watchdog → family tracking link → post-visit feedback.

## Setup

### Prerequisites

- Node.js 20+
- Docker (for Postgres locally)

### Install & run

One command installs everything, starts Postgres, migrates, seeds demo
data, and launches the dev server — see `REQUIREMENTS.md` for details:

```bash
npm run setup
```

Or step by step:

```bash
npm install
npx prisma generate

# Fill in real values — see .env.example for what each one does and how
# to generate SESSION_SECRET/NEXTAUTH_SECRET. Never commit this file.
cp .env.example .env.local

docker compose up -d db      # Postgres only, bound to 127.0.0.1
npx prisma migrate deploy
npm run db:seed              # optional demo data (idempotent, safe to re-run)

npm run dev
```

Open http://localhost:3000. Admin dashboard is at `/admin` — the password
is whatever you set as `ADMIN_PASSWORD` in `.env.local`. There is no
default: in production, an unset `ADMIN_PASSWORD` or `SESSION_SECRET`
makes the app refuse to serve requests rather than fall back to a known
value (see `lib/env.ts`).

### Tests

```bash
npm test              # Vitest unit tests
npx playwright test    # E2E — needs the app running against a seeded DB;
                       # see comments at the top of each file in e2e/
```

### Build for production

```bash
npm run build
npm start
```

Or via Docker (matches what's actually deployed — see `Dockerfile` and
`docker-compose.yml`):

```bash
docker compose up -d --build
```

### Deploying

See `DEPLOYMENT.md` — covers hosting recommendation (and why, architecturally,
it isn't Vercel), the environment variable checklist, health checks, and backups.

## Project structure

```
app/
├── (public)/              # Marketing site, booking form, account pages
├── admin/                 # Admin panel (page.tsx + components/admin/*)
├── api/                   # Route handlers — see middleware.ts for the
│                          #   admin-session gate and public-route allowlist
├── track/[ref]/           # Connector-facing OTP + live-ride page
├── family/[token]/        # Family-facing live tracking + feedback page
└── globals.css            # Design tokens (CSS custom properties) + Tailwind layers

components/
├── admin/                 # Admin panel components (forms, cards, ui/ primitives)
├── marketing/              # Landing page sections
└── shared/                 # Navbar, Footer, WhatsApp FAB, Providers

lib/                        # Auth, validation (zod), rate limiting, CSP,
                             # date-range logic, CSV export, the live-location
                             # watchdog, WhatsApp sending, logging

prisma/                     # Schema + migrations (Postgres)
e2e/                         # Playwright specs
```

## Brand colors

Defined once as CSS custom properties in `app/globals.css` (`--orange`,
`--teal`, `--navy`, `--dark`, `--muted`) and mirrored in `tailwind.config.ts`.

| Name   | Hex       | Usage                         |
|--------|-----------|--------------------------------|
| Orange | `#E87722` | CTAs, logo, key headings       |
| Navy   | `#1B3A4B` | Hero background, footer        |
| Teal   | `#2AB5A0` | Highlights, icons, philosophy  |
| Dark   | `#1A1A2E` | Body text                      |
| Muted  | `#6B7280` | Secondary text                 |

## Contact details (live in code)

- Phone: +91 94920 62113
- Email: care@healthconnectors.in
- Hours: Mon–Sat, 9 AM–6 PM
- WhatsApp: https://wa.me/919492062113
