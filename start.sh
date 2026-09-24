#!/bin/sh
set -e

# The marketing instance (vitana.rsvp: landing, demos, templates) has no
# database at all — see src/lib/instance-mode.ts. Skip straight to the app
# instead of waiting ~2 minutes on a DB that will never come up.
if [ "$(echo "${INSTANCE_MODE:-}" | tr '[:upper:]' '[:lower:]')" = "marketing" ]; then
  echo "=== INSTANCE_MODE=marketing: no database, starting Next.js Web App ==="
  exec node server.js
fi

echo "=== Preparing Database ==="
echo "Waiting for database to become reachable and running prisma db push..."

# Temporarily disable set -e so we can handle connection failures inside our retry loop
set +e

MAX_RETRIES=30
RETRY_COUNT=0
DELAY=4

until prisma db push --accept-data-loss || [ $RETRY_COUNT -eq $MAX_RETRIES ]; do
  RETRY_COUNT=$((RETRY_COUNT + 1))
  echo "Database connection not ready yet (attempt $RETRY_COUNT/$MAX_RETRIES). Retrying in ${DELAY}s..."
  sleep $DELAY
done

# Re-enable set -e for the web application execution
set -e

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
  echo "WARNING: Could not connect to database after $MAX_RETRIES attempts. Starting Next.js web application anyway..."
fi

echo "=== Starting Next.js Web App ==="
exec node server.js
