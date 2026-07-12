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

echo "==> Starting Postgres (docker compose)"
docker compose up -d db

echo "==> Waiting for Postgres to be healthy"
until [ "$(docker compose ps db --format '{{.Health}}')" = "healthy" ]; do sleep 1; done

echo "==> Applying database migrations"
npx prisma migrate deploy

echo "==> Seeding demo data (safe to re-run)"
npm run db:seed

echo ""
echo "Setup complete. Starting the dev server — press Ctrl+C to stop."
echo "  App:   http://localhost:3000"
echo "  Admin: http://localhost:3000/admin"
echo ""
npm run dev
