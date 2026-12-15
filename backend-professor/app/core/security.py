import hashlib
import hmac
import os
import secrets
import time
from urllib.parse import urlparse

from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from fastapi import Depends, HTTPException, Request

SESSION_COOKIE_NAME = "ninho_admin_session"
RATE_LIMIT_WINDOW_SECONDS = 60
RATE_LIMIT_MAX_ATTEMPTS = 5
MIN_SESSION_SECRET_LENGTH = 32

# Segredo efêmero gerado aleatoriamente por processo apenas para desenvolvimento
_EPHEMERAL_SESSION_SECRET = secrets.token_urlsafe(32)

DEFAULT_LOCAL_ORIGINS = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:8080",
    "http://localhost:8080",
    "http://127.0.0.1:8085",
    "http://localhost:8085",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
]

# Argon2id explícito para verificação segura de senha
_password_hasher = PasswordHasher(type=Type.ID)

# Armazenamento em memória de sessões e tentativas de login
_SESSIONS: dict[str, dict] = {}
_LOGIN_ATTEMPTS: dict[str, list[float]] = {}


def get_session_secret() -> str:
    app_env = os.getenv("APP_ENV", "development").strip().lower()
    env_secret = os.getenv("SESSION_SECRET", "").strip()
    if env_secret:
        if len(env_secret) < MIN_SESSION_SECRET_LENGTH:
            raise RuntimeError(
                f"SESSION_SECRET deve ter pelo menos {MIN_SESSION_SECRET_LENGTH} caracteres."
            )
        return env_secret
    if app_env == "production":
        raise RuntimeError(
            "SESSION_SECRET é obrigatório em produção e deve ser carregado por variável de ambiente."
        )
    return _EPHEMERAL_SESSION_SECRET


def _sign_session_id(session_id: str) -> str:
    secret = get_session_secret().encode("utf-8")
    sig = hmac.new(secret, session_id.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{session_id}.{sig}"


def _extract_verified_session_id(session_token: str | None) -> str | None:
    if not session_token or "." not in session_token:
        return None
    session_id, provided_sig = session_token.rsplit(".", 1)
    if not session_id or not provided_sig:
        return None
    secret = get_session_secret().encode("utf-8")
    expected_sig = hmac.new(secret, session_id.encode("utf-8"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(provided_sig, expected_sig):
        return None
    return session_id


def get_allowed_origins() -> list[str]:
    env_origins = os.getenv("ALLOWED_ORIGINS", "").strip()
    if env_origins:
        return [origin.strip() for origin in env_origins.split(",") if origin.strip()]
    return list(DEFAULT_LOCAL_ORIGINS)


def get_session_ttl() -> int:
    raw = os.getenv("SESSION_TTL_SECONDS", "1800").strip()
    try:
        ttl = int(raw)
        return max(1, ttl)
    except ValueError:
        return 1800


def is_cookie_secure() -> bool:
    app_env = os.getenv("APP_ENV", "development").strip().lower()
    cookie_secure = os.getenv("COOKIE_SECURE", "").strip().lower()
    if cookie_secure in {"true", "1", "yes"}:
        return True
    return app_env == "production"


def verify_admin_credentials(email: str, password: str) -> bool:
    expected_email = os.getenv("ADMIN_EMAIL", "").strip()
    expected_hash = os.getenv("ADMIN_PASSWORD_HASH", "").strip()

    if not expected_email or not expected_hash:
        return False

    email_matches = hmac.compare_digest(email.strip().lower(), expected_email.lower())
    if not email_matches:
        return False

    try:
        return _password_hasher.verify(expected_hash, password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def create_session(email: str) -> str:
    now = time.time()
    expired_ids = [sid for sid, data in _SESSIONS.items() if data["expires_at"] <= now]
    for sid in expired_ids:
        _SESSIONS.pop(sid, None)

    session_id = secrets.token_urlsafe(32)
    _SESSIONS[session_id] = {
        "email": email,
        "expires_at": now + get_session_ttl(),
    }
    return _sign_session_id(session_id)


def get_session(session_id: str | None) -> dict | None:
    raw_session_id = _extract_verified_session_id(session_id)
    if not raw_session_id:
        return None
    session = _SESSIONS.get(raw_session_id)
    if not session:
        return None
    if session["expires_at"] <= time.time():
        _SESSIONS.pop(raw_session_id, None)
        return None
    return session


def invalidate_session(session_id: str | None) -> None:
    raw_session_id = _extract_verified_session_id(session_id)
    if raw_session_id:
        _SESSIONS.pop(raw_session_id, None)


def _rate_limit_keys(client_ip: str, email: str | None = None) -> list[str]:
    keys = [f"ip:{client_ip or 'unknown'}"]
    if email and email.strip():
        keys.append(f"account:{email.strip().lower()}")
    return keys


def check_login_rate_limit(client_ip: str, email: str | None = None) -> None:
    now = time.time()
    for key in _rate_limit_keys(client_ip, email):
        recent = [
            ts for ts in _LOGIN_ATTEMPTS.get(key, [])
            if now - ts < RATE_LIMIT_WINDOW_SECONDS
        ]
        if recent:
            _LOGIN_ATTEMPTS[key] = recent
        else:
            _LOGIN_ATTEMPTS.pop(key, None)

        if len(recent) >= RATE_LIMIT_MAX_ATTEMPTS:
            raise HTTPException(
                status_code=429,
                detail="Muitas tentativas de login. Aguarde antes de tentar novamente.",
                headers={"Retry-After": str(RATE_LIMIT_WINDOW_SECONDS)},
            )


def record_failed_login(client_ip: str, email: str | None = None) -> None:
    now = time.time()
    for key in _rate_limit_keys(client_ip, email):
        attempts = _LOGIN_ATTEMPTS.setdefault(key, [])
        attempts.append(now)


def clear_login_attempts(client_ip: str, email: str | None = None) -> None:
    for key in _rate_limit_keys(client_ip, email):
        _LOGIN_ATTEMPTS.pop(key, None)


def verify_csrf_origin(request: Request) -> None:
    allowed = set(get_allowed_origins())
    origin = request.headers.get("origin")
    if origin:
        if origin not in allowed:
            raise HTTPException(status_code=403, detail="Origem não autorizada (CSRF).")
        return

    referer = request.headers.get("referer")
    if referer:
        parsed = urlparse(referer)
        if not parsed.scheme or not parsed.netloc:
            raise HTTPException(status_code=403, detail="Referer não autorizado (CSRF).")
        referer_origin = f"{parsed.scheme}://{parsed.netloc}"
        if referer_origin not in allowed:
            raise HTTPException(status_code=403, detail="Referer não autorizado (CSRF).")
        return

    raise HTTPException(status_code=403, detail="Cabeçalho Origin ou Referer ausente (CSRF).")


def get_current_admin(request: Request) -> str:
    session_id = request.cookies.get(SESSION_COOKIE_NAME)
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=401, detail="Não autenticado.")
    return session["email"]


def require_admin_csrf(
    request: Request,
    admin_email: str = Depends(get_current_admin),
) -> str:
    verify_csrf_origin(request)
    return admin_email
