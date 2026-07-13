#!/bin/bash
# One-command local bootstrap: installs deps, generates secrets, starts
# Postgres, migrates, seeds demo data, and launches the dev server.
#
# Usage: ./setup.sh
set -e

command -v node >/dev/null || { echo "Node.js 20+ is required — https://nodejs.org"; exit 1; }
command -v docker >/dev/null || { echo "Docker is required — https://docker.com"; exit 1; }
docker info >/dev/null 2>&1 || { echo "Docker is installed but not running — start Docker Desktop and re-run."; exit 1; }

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Node.js 20+ is required (found $(node -v))."
  exit 1
fi

echo "==> Installing npm dependencies"
npm install

echo "==> Generating Prisma client"
npx prisma generate

if [ ! -f .env.local ]; then
  echo "==> Creating .env.local with fresh generated secrets"
  cp .env.example .env.local
  DB_PASS=$(openssl rand -hex 16)
  SESSION_SECRET=$(openssl rand -hex 32)
  NEXTAUTH_SECRET=$(openssl rand -hex 32)
  ADMIN_PASSWORD=$(openssl rand -hex 8)
  sed -i.bak \
    -e "s#CHANGE_ME_DB_PASSWORD#${DB_PASS}#" \
    -e "s#CHANGE_ME_ADMIN_PASSWORD#${ADMIN_PASSWORD}#" \
    -e "s#CHANGE_ME_64_CHAR_RANDOM_HEX#${SESSION_SECRET}#" \
    -e "s#CHANGE_ME_ANOTHER_64_CHAR_RANDOM_HEX#${NEXTAUTH_SECRET}#" \
    -e "s#https://kinzocare.in#http://localhost:3000#g" \
    .env.local
  rm -f .env.local.bak
  if grep -q "CHANGE_ME" .env.local; then
    echo "Generated .env.local still has an unfilled CHANGE_ME placeholder — aborting before starting anything." >&2
    exit 1
  fi
  echo "    Generated ADMIN_PASSWORD: ${ADMIN_PASSWORD}  (also saved in .env.local)"
  echo "    Google sign-in and Twilio WhatsApp are left blank — optional for local dev,"
  echo "    fill them into .env.local later if you need those features."
else
  echo "==> .env.local already exists — leaving it untouched"
fi

# docker compose needs POSTGRES_PASSWORD in the shell env to interpolate
# docker-compose.yml — it does NOT read .env.local automatically (only a
# file literally named .env), so this must happen before any compose command.
set -a; source .env.local; set +a

# Something may already be listening on this port — either this project's
# own compose-managed db from a previous run, or a Postgres started some
# other way (e.g. directly with `docker run`) pointed at by an existing
# .env.local. Either way, if it is already accepting connections there is
# real data on it; starting a second Postgres on the same port would just
# collide and fail, so reuse what is already there instead of erroring.
DB_PORT_FROM_URL=$(node -p "new URL(process.env.DATABASE_URL).port")
if (echo > "/dev/tcp/127.0.0.1/${DB_PORT_FROM_URL}") 2>/dev/null; then
  echo "==> Postgres is already running on port ${DB_PORT_FROM_URL} — reusing it"
else
  echo "==> Starting Postgres (docker compose)"
  docker compose up -d db

  echo "==> Waiting for Postgres to be healthy"
  until [ "$(docker compose ps db --format '{{.Health}}')" = "healthy" ]; do sleep 1; done
fi

echo "==> Applying database migrations"
npx prisma migrate deploy

echo "==> Seeding demo data (safe to re-run)"
npm run db:seed

# Every generated WhatsApp/tracking/family link is built from
# NEXT_PUBLIC_APP_URL (see lib/whatsapp.ts). If the dev server silently
# lands on a different port than that URL says (Next.js does this on its
# own whenever the intended port is already taken), every one of those
# links points at the wrong place and looks "broken" with no error message
# anywhere — this was the actual cause of the tracking link not working
# earlier. Fixed here by pinning the dev server to the exact port
# NEXT_PUBLIC_APP_URL expects, and clearing that port first if needed.
DEV_PORT=$(node -p "new URL(process.env.NEXT_PUBLIC_APP_URL).port || 3000")

PORT_PID=$(lsof -ti tcp:"${DEV_PORT}" -sTCP:LISTEN 2>/dev/null || true)
if [ -n "$PORT_PID" ]; then
  PORT_CMD=$(ps -p "$PORT_PID" -o command= 2>/dev/null || true)
  # The process's open files including this exact project directory is the
  # real signal here — checking the command name too is unreliable, e.g. on
  # macOS a Next.js dev server's process name shows as "next-server", not
  # "node", even though it is one.
  if lsof -p "$PORT_PID" 2>/dev/null | grep -q "$(pwd)"; then
    echo "==> Port ${DEV_PORT} is held by a leftover dev server from this project (PID ${PORT_PID}) — stopping it"
    kill "$PORT_PID"
    sleep 1
  else
    echo "Port ${DEV_PORT} is in use by something else (PID ${PORT_PID}: ${PORT_CMD})." >&2
    echo "NEXT_PUBLIC_APP_URL in .env.local expects this app on port ${DEV_PORT}." >&2
    echo "Free that port, or change NEXT_PUBLIC_APP_URL and DATABASE_URL's port in .env.local, then re-run." >&2
    exit 1
  fi
fi

echo ""
echo "Setup complete. Starting the dev server — press Ctrl+C to stop."
echo "  App:   ${NEXT_PUBLIC_APP_URL}"
echo "  Admin: ${NEXT_PUBLIC_APP_URL}/admin"
echo ""
npm run dev -- -p "$DEV_PORT"
