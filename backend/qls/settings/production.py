from decouple import Csv, config

from .base import *  # noqa: F403, F401

DEBUG = False

ALLOWED_HOSTS = config("DJANGO_ALLOWED_HOSTS", cast=Csv())

# ── Static files ─────────────────────────────────────────────────────────────
# Hashed filenames + pre-compressed .gz/.br siblings for WhiteNoise to serve.
# Requires `collectstatic` output (incl. staticfiles.json) to be present in the
# deployment — on Vercel there is no build step, so it is committed to the repo.
STORAGES = {
    **STORAGES,  # noqa: F405
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

# ── HTTPS / HSTS ──────────────────────────────────────────────────────────────
SECURE_SSL_REDIRECT = True
# Fly's health checker reaches the machine directly over plain HTTP on the
# internal port, with no X-Forwarded-Proto for SECURE_PROXY_SSL_HEADER to read.
# Without this exemption Django answers the probe with a 301 to https, the check
# never sees a 200, and Fly restarts an otherwise healthy machine.
SECURE_REDIRECT_EXEMPT = [r"^health/$", r"^health/ready/$"]
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

# ── CORS (restrict to real domain) ───────────────────────────────────────────
CORS_ALLOWED_ORIGINS = config("CORS_ALLOWED_ORIGINS", cast=Csv(), default="")
CORS_ALLOW_CREDENTIALS = True

# ── Celery execution mode ────────────────────────────────────────────────────
# Tasks are queued and consumed by the `worker` process (see fly.toml), which is
# the point of deploying to a host that runs long-lived processes: the tutor's
# LLM call and the numpy simulations stay off the request path.
#
# Set CELERY_EAGER=true only on a host with no worker — tasks then run inline in
# the request. Without a worker AND without this, a queued task is never
# consumed: the tutor polls a PENDING message forever.
CELERY_TASK_ALWAYS_EAGER = config("CELERY_EAGER", default=False, cast=bool)

# Only consulted in eager mode. Don't propagate: both tasks already catch their
# own exceptions and record ERROR/failed status on the row the client polls.
# Letting the exception escape would turn a handled failure into a 500 on the
# POST, and the client would lose the message id it needs to poll.
CELERY_TASK_EAGER_PROPAGATES = False

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "json": {
            "()": "pythonjsonlogger.jsonlogger.JsonFormatter",
            "format": "%(asctime)s %(name)s %(levelname)s %(message)s",
        }
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "json",
        },
    },
    "root": {"handlers": ["console"], "level": "INFO"},
    "loggers": {
        "django.security": {"handlers": ["console"], "level": "WARNING"},
        "apps": {"handlers": ["console"], "level": "INFO"},
    },
}

import sentry_sdk  # noqa: E402
from sentry_sdk.integrations.celery import CeleryIntegration
from sentry_sdk.integrations.django import DjangoIntegration
from sentry_sdk.integrations.redis import RedisIntegration

SENTRY_DSN = config("SENTRY_DSN", default="")
if SENTRY_DSN:
    sentry_sdk.init(
        dsn=SENTRY_DSN,
        integrations=[DjangoIntegration(), CeleryIntegration(), RedisIntegration()],
        traces_sample_rate=0.1,
        send_default_pii=False,
    )
