# Requirements — what to install, and the one command that runs everything

## Prerequisites (install these yourself first)

| Requirement | Version | Check with | Get it from |
|---|---|---|---|
| Node.js | 20 or newer | `node -v` | https://nodejs.org |
| npm | comes with Node | `npm -v` | — |
| Docker Desktop | any recent version, must be **running** | `docker info` | https://docker.com |

That's it — everything else (Postgres, npm packages, the Prisma client) is installed
and started automatically by the command below. You do **not** need Postgres
installed on your machine; it runs inside Docker.

## One command

```bash
npm run setup
```

(equivalent to running `./setup.sh` directly)

This single command:

1. Checks Node/Docker are present and Docker is actually running
2. Runs `npm install` — installs every package in `package.json`
3. Runs `npx prisma generate` — builds the type-safe database client
4. Creates `.env.local` if it doesn't already exist, with fresh random secrets
   generated for you (`POSTGRES_PASSWORD`, `SESSION_SECRET`, `NEXTAUTH_SECRET`,
   `ADMIN_PASSWORD`) — printed once at the end so you can save the admin
   password. If `.env.local` already exists, it's left untouched.
5. Starts Postgres in Docker (`docker compose up -d db`) and waits until it
   reports healthy
6. Applies all database migrations (`prisma migrate deploy`)
7. Seeds demo data — 3 connectors, 5 bookings, 1 contact (safe to re-run)
8. Starts the dev server

When it finishes you'll see:

```
App:   http://localhost:3000
Admin: http://localhost:3000/admin
```

Press `Ctrl+C` to stop the dev server. Postgres keeps running in Docker in the
background (`docker compose stop db` to stop it, `npm run setup` again to
pick up where you left off — it won't overwrite your data or your `.env.local`).

## Optional — only needed for specific features

These are blank after setup and the app runs fine without them; fill them
into `.env.local` only if you need the feature:

| Variable | Needed for |
|---|---|
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Customer Google sign-in on `/account` (get from https://console.cloud.google.com/apis/credentials) |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_WHATSAPP_FROM` | Automatic WhatsApp messages (OTP, tracking links, emergency alerts). Without these, the admin panel still shows the links/OTP on screen to send manually |

## Verifying it worked

```bash
npm test              # unit tests — should print "28 passed"
npx playwright test   # E2E tests — needs the dev server running (from step 8 above)
```

## Deploying to production

This script is for **local development only**. For production deployment
(Render/Railway, environment variables, health checks, backups), see
`DEPLOYMENT.md` and `TECH_STACK.md`.
