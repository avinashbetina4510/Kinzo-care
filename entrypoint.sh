#!/bin/sh
set -e

# Retries the database step a few times before giving up. On a managed
# host, DATABASE_URL can point at a database that is not reachable in the
# first second or two the container is up (a redeploy racing the database's
# own restart, DNS not yet resolved, a brief network blip) — without this,
# one bad moment crashes the container immediately and the platform has to
# restart it from scratch, when simply waiting a few seconds would have
# worked the first time.
run_with_retry() {
  attempt=1
  max_attempts=5
  while [ $attempt -le $max_attempts ]; do
    if "$@"; then return 0; fi
    echo "Database not ready (attempt $attempt/$max_attempts) — retrying in $((attempt * 2))s..."
    sleep $((attempt * 2))
    attempt=$((attempt + 1))
  done
  echo "Database still unreachable after $max_attempts attempts — giving up."
  return 1
}

# Apply committed migrations if present (production-safe, versioned);
# fall back to db push for a fresh setup without migration files.
if [ -d "prisma/migrations" ] && ls prisma/migrations/*/ >/dev/null 2>&1; then
  echo "Applying Prisma migrations..."
  run_with_retry node node_modules/prisma/build/index.js migrate deploy
else
  echo "No migrations found — pushing schema..."
  run_with_retry node node_modules/prisma/build/index.js db push --skip-generate
fi

exec node server.js
