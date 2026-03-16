#!/usr/bin/env sh
set -e

echo "Running database migrations..."
alembic -c alembic.ini upgrade head

echo "Starting API server..."
exec "$@"

