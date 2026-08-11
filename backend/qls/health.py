"""Liveness and readiness endpoints for the platform health checker.

Deliberately split. Fly restarts a machine whose health check fails, so the
check it polls must only answer "is this process serving?" — if it also tested
Postgres, a brief Neon blip would take down every healthy machine at once and
turn a recoverable outage into a cold restart loop.

``/health/`` is the one Fly polls. ``/health/ready/`` actually touches the
database and cache; use it by hand, or from a deploy smoke test.
"""
from django.db import connection
from django.core.cache import cache
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt


@csrf_exempt
def liveness(request):
    return JsonResponse({"status": "ok"})


@csrf_exempt
def readiness(request):
    checks = {}

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        checks["database"] = "ok"
    except Exception as exc:
        checks["database"] = f"error: {exc}"

    # The cache is configured with IGNORE_EXCEPTIONS, so a dead Redis returns
    # None rather than raising — compare the round-tripped value to catch it.
    try:
        cache.set("health:probe", "ok", 10)
        checks["cache"] = "ok" if cache.get("health:probe") == "ok" else "error: unreachable"
    except Exception as exc:
        checks["cache"] = f"error: {exc}"

    healthy = all(v == "ok" for v in checks.values())
    return JsonResponse(
        {"status": "ok" if healthy else "degraded", "checks": checks},
        status=200 if healthy else 503,
    )
