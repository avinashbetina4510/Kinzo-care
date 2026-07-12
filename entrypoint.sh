#!/bin/sh
set -e

# Apply committed migrations if present (production-safe, versioned);
# fall back to db push for a fresh setup without migration files.
if [ -d "prisma/migrations" ] && ls prisma/migrations/*/ >/dev/null 2>&1; then
  echo "Applying Prisma migrations..."
  node node_modules/prisma/build/index.js migrate deploy
else
  echo "No migrations found — pushing schema..."
  node node_modules/prisma/build/index.js db push --skip-generate
fi

exec node server.js
