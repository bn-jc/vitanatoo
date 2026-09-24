#!/bin/sh
set -e

# No DATABASE_URL = database-free deploy (e.g. a marketing instance serving
# only the landing page and the built-in demo invitations). Skip the
# db push retry loop below, which would otherwise delay startup ~2 minutes
# and outlast the Docker health check.
if [ -z "$DATABASE_URL" ]; then
  echo "=== DATABASE_URL not set — skipping database setup (database-free mode) ==="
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
