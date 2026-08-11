#!/bin/sh
set -e

# Migrations are NOT run here on purpose. Every machine boots this script, so
# running them here means N machines racing the same migration on each deploy.
# Fly runs them once per release instead (see `release_command` in fly.toml);
# docker-compose runs them in its own `command:` override.
#
# collectstatic is baked into the image at build time (see Dockerfile).

echo "[entrypoint] Starting gunicorn on 0.0.0.0:${PORT:-8000}..."
exec gunicorn qls.wsgi:application \
  --bind "0.0.0.0:${PORT:-8000}" \
  --workers "${GUNICORN_WORKERS:-2}" \
  --threads "${GUNICORN_THREADS:-4}" \
  --timeout 120 \
  --access-logfile - \
  --error-logfile -
