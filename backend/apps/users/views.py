import logging
import uuid

from django.conf import settings
from django.contrib.auth import get_user_model
from django.middleware.csrf import get_token
from django.utils.text import slugify
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .models import UserProgress
from .serializers import (
    UserProgressSerializer,
    UserSerializer,
    UserUpdateSerializer,
)

User = get_user_model()
logger = logging.getLogger(__name__)

JWT_SETTINGS = settings.SIMPLE_JWT

# Path the refresh cookie is scoped to. It deliberately does not default to "/"
# — the refresh token is the long-lived credential, so it is only sent to the
# auth endpoints rather than on every API call.
#
# It must cover BOTH /api/auth/token/refresh/ and /api/auth/logout/. It used to
# be the refresh URL alone, which silently broke logout: a browser only sends a
# cookie to paths matching its Path attribute, so logout never received the
# token, never blacklisted it, and (deleting at the default "/") never cleared
# it either. The refresh token stayed live in the browser for its full lifetime
# after the user logged out.
#
# Transition note: cookies issued before this change sit at the old narrower
# path and cannot be deleted by logout (only one Set-Cookie per name is possible
# — see LogoutView). They stop mattering as soon as the user signs in again,
# which reissues at this path, and expire on their own within the refresh
# lifetime regardless.
REFRESH_COOKIE_PATH = "/api/auth/"


def _unique_username(base: str) -> str:
    """Derive a unique, URL-safe username from a Google display name or email."""
    candidate = slugify(base).replace("-", "_")[:20] or "user"
    username = candidate
    while User.objects.filter(username=username).exists():
        username = f"{candidate}_{uuid.uuid4().hex[:6]}"
    return username


def _set_auth_cookies(response: Response, access: str, refresh: str) -> None:
    samesite = JWT_SETTINGS.get("AUTH_COOKIE_SAMESITE", "Lax")
    secure = JWT_SETTINGS.get("AUTH_COOKIE_SECURE", True)
    response.set_cookie(
        JWT_SETTINGS["AUTH_COOKIE"],
        access,
        max_age=int(JWT_SETTINGS["ACCESS_TOKEN_LIFETIME"].total_seconds()),
        httponly=True,
        secure=secure,
        samesite=samesite,
        path="/",
    )
    response.set_cookie(
        JWT_SETTINGS["AUTH_COOKIE_REFRESH"],
        refresh,
        max_age=int(JWT_SETTINGS["REFRESH_TOKEN_LIFETIME"].total_seconds()),
        httponly=True,
        secure=secure,
        samesite=samesite,
        path=REFRESH_COOKIE_PATH,
    )


class GoogleAuthView(APIView):
    """Authenticate via a Google ID token (Google Identity Services credential).

    The frontend obtains the ID token from Google's Sign-In button and POSTs it
    here. We verify it against our OAuth client ID, then get-or-create the user
    and issue the same httpOnly JWT cookies used elsewhere. There is no
    email/password path — Google is the only identity provider.
    """

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        if not settings.GOOGLE_CLIENT_ID:
            logger.error("Google auth attempted but GOOGLE_CLIENT_ID is not configured.")
            return Response(
                {"detail": "Google sign-in is not configured on the server."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        credential = request.data.get("credential", "")
        if not credential:
            return Response({"detail": "Missing Google credential."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            idinfo = id_token.verify_oauth2_token(
                credential, google_requests.Request(), settings.GOOGLE_CLIENT_ID
            )
        except ValueError:
            logger.warning("Rejected invalid Google credential.")
            return Response({"detail": "Invalid Google credential."}, status=status.HTTP_401_UNAUTHORIZED)

        if not idinfo.get("email_verified"):
            return Response(
                {"detail": "Your Google email is not verified."}, status=status.HTTP_403_FORBIDDEN
            )

        email = idinfo["email"].lower().strip()
        display_name = idinfo.get("name") or email.split("@")[0]

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "username": _unique_username(display_name),
                "is_verified": True,
                "oauth_provider": "google",
            },
        )
        if created:
            user.set_unusable_password()
            user.save(update_fields=["password"])
            UserProgress.objects.create(user=user)
            logger.info("New user created via Google: %s", user.email)
        elif not user.is_active:
            return Response({"detail": "Account is disabled."}, status=status.HTTP_403_FORBIDDEN)

        refresh = RefreshToken.for_user(user)
        response = Response(
            {
                "user": UserSerializer(user).data,
                "message": "Login successful.",
                "created": created,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
        _set_auth_cookies(response, str(refresh.access_token), str(refresh))
        logger.info("Google auth succeeded for %s (created=%s)", user.email, created)
        return response


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.COOKIES.get(JWT_SETTINGS.get("AUTH_COOKIE_REFRESH", "refresh_token"))
        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except TokenError:
                # Already expired or blacklisted — the user is logged out either
                # way, so this is not an error worth failing the request over.
                logger.info("Logout: refresh token already invalid for %s", request.user)
        else:
            # Reaching here means the cookie did not arrive. That is what the
            # path bug looked like, and it means the token is still live, so it
            # is worth seeing rather than silently succeeding.
            logger.warning("Logout: no refresh cookie received for %s — token not blacklisted", request.user)

        response = Response({"message": "Logged out successfully."})
        # A cookie is identified by (name, domain, path), so the delete must
        # repeat the path it was set with — deleting at the default "/" leaves a
        # cookie scoped to /api/auth/ untouched.
        #
        # Only one delete per cookie name is possible: HttpResponse.cookies is a
        # SimpleCookie keyed by name, so a second delete_cookie for the same name
        # overwrites the first rather than emitting a second Set-Cookie header.
        # Clearing the legacy path too is therefore not an option here — the
        # blacklist above is what covers it, since that invalidates the token
        # server-side no matter which path the browser filed it under.
        response.delete_cookie(JWT_SETTINGS["AUTH_COOKIE"], path="/")
        response.delete_cookie(JWT_SETTINGS["AUTH_COOKIE_REFRESH"], path=REFRESH_COOKIE_PATH)
        return response


class TokenRefreshCookieView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        refresh_token = request.COOKIES.get(JWT_SETTINGS.get("AUTH_COOKIE_REFRESH", "refresh_token"))
        if not refresh_token:
            return Response({"detail": "Refresh token not found."}, status=status.HTTP_401_UNAUTHORIZED)

        try:
            token = RefreshToken(refresh_token)
            access = str(token.access_token)
            new_refresh = str(token)
        except TokenError as e:
            return Response({"detail": str(e)}, status=status.HTTP_401_UNAUTHORIZED)

        response = Response({"message": "Token refreshed."})
        _set_auth_cookies(response, access, new_refresh)
        return response


class MeView(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return UserUpdateSerializer
        return UserSerializer

    def get_object(self):
        return self.request.user


class UserProgressView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserProgressSerializer

    def get_object(self):
        progress, _ = UserProgress.objects.get_or_create(user=self.request.user)
        return progress


class CSRFView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({"csrfToken": get_token(request)})
