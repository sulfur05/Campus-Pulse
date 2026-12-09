import base64
import hashlib
import hmac
import json
import logging
import os
import secrets
import time
from datetime import datetime, timedelta

from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app import models
from app.database import get_db

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))
logger = logging.getLogger(__name__)
TOKEN_TTL_SECONDS = int(os.getenv("CAMPUSPULSE_SESSION_TTL_SECONDS", str(60 * 60 * 8)))
_secret_key = os.getenv("CAMPUSPULSE_SECRET_KEY")
_is_production = os.getenv("CAMPUSPULSE_ENV", "development").lower() == "production"
if not _secret_key or len(_secret_key) < 32 or "replace-with" in _secret_key.lower():
    if _is_production:
        raise RuntimeError("CAMPUSPULSE_SECRET_KEY must be configured in production.")
    _secret_key = secrets.token_urlsafe(48)
    logger.warning("CAMPUSPULSE_SECRET_KEY is unset or invalid; sessions will expire when the server restarts.")
SECRET_KEY = _secret_key
SESSION_COOKIE_NAME = "campuspulse_session"


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def create_access_token(db: Session, user_id: int, role: str, email: str) -> str:
    session_id = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(seconds=TOKEN_TTL_SECONDS)
    payload = {
        "sub": user_id,
        "role": role,
        "email": email,
        "sid": session_id,
        "exp": int(expires_at.timestamp()),
    }
    encoded_payload = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode())
    signature = hmac.new(SECRET_KEY.encode(), encoded_payload.encode("ascii"), hashlib.sha256).digest()
    db.add(models.AuthSession(id=session_id, user_id=user_id, expires_at=expires_at))
    db.commit()
    return f"{encoded_payload}.{_b64url_encode(signature)}"


def decode_access_token(token: str) -> dict | None:
    try:
        encoded_payload, encoded_signature = token.split(".", 1)
        expected = hmac.new(SECRET_KEY.encode(), encoded_payload.encode("ascii"), hashlib.sha256).digest()
        if not hmac.compare_digest(expected, _b64url_decode(encoded_signature)):
            return None
        payload = json.loads(_b64url_decode(encoded_payload).decode())
        if payload.get("exp", 0) < time.time() or not payload.get("sid"):
            return None
        return payload
    except Exception:
        return None


def get_token_from_request(request: Request) -> str | None:
    cookie_token = request.cookies.get(SESSION_COOKIE_NAME)
    if cookie_token:
        return cookie_token
    authorization = request.headers.get("authorization", "")
    scheme, _, token = authorization.partition(" ")
    return token.strip() if scheme.lower() == "bearer" and token.strip() else None


def get_optional_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> models.User | None:
    token = get_token_from_request(request)
    payload = decode_access_token(token) if token else None
    if not payload:
        return None
    session = db.query(models.AuthSession).filter(
        models.AuthSession.id == payload["sid"],
        models.AuthSession.user_id == payload["sub"],
        models.AuthSession.revoked_at.is_(None),
        models.AuthSession.expires_at > datetime.utcnow(),
    ).first()
    if not session:
        return None
    return db.query(models.User).filter(models.User.id == payload["sub"]).first()


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> models.User:
    user = get_optional_current_user(request, db)
    if not user:
        raise HTTPException(status_code=401, detail="Session is missing, expired, or revoked.")
    return user


def get_current_student(user: models.User = Depends(get_current_user)) -> models.User:
    if user.role != "student":
        raise HTTPException(status_code=403, detail="Student access required.")
    return user


def get_current_admin(user: models.User = Depends(get_current_user)) -> models.User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required.")
    return user
