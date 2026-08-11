FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# System deps for psycopg2 and Pillow
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    libjpeg-dev \
    libpng-dev \
    libwebp-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

# Bake the static files into the image. Settings must import for this to run,
# so feed it throwaway values — collectstatic touches no external service, and
# none of these are baked into the output. Real values arrive as Fly secrets.
RUN DJANGO_SETTINGS_MODULE=qls.settings.production \
    DJANGO_SECRET_KEY=build-time-only \
    DJANGO_ALLOWED_HOSTS=localhost \
    DATABASE_URL=postgres://build:build@localhost:5432/build \
    python manage.py collectstatic --noinput

# --system users default to /nonexistent as their home. Gunicorn 26's control
# server tries to open a socket under $HOME and logs a permission error on every
# boot, so give the user a real, writable home.
RUN addgroup --system qls \
    && adduser --system --ingroup qls --home /home/qls qls \
    && mkdir -p /home/qls \
    && chown -R qls:qls /app /home/qls \
    && chmod +x /app/docker-entrypoint.sh

ENV HOME=/home/qls
USER qls

EXPOSE 8000
CMD ["/app/docker-entrypoint.sh"]
