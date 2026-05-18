#!/bin/sh
set -e

echo "=== Preparing SQLite Database ==="
echo "Running prisma db push to ensure database schema is up-to-date..."
npx prisma db push --accept-data-loss

echo "=== Starting Next.js Web App ==="
npm run start
