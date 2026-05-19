#!/bin/sh
set -e

echo "=== Preparing Database ==="
echo "Running prisma db push to ensure database schema is up-to-date..."
prisma db push --accept-data-loss

echo "=== Starting Next.js Web App ==="
exec node server.js
