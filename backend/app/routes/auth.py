import hashlib
import hmac
import logging
import os
import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app import models
from app.auth_utils import (
    SECRET_KEY,
    SESSION_COOKIE_NAME,
    TOKEN_TTL_SECONDS,
    create_access_token,
    decode_access_token,
    get_current_user,
    get_token_from_request,
)
from app.database import get_db
from app.services.email_service import send_email
from app.schemas.auth import (
    AdminLoginRequest,
    AuthUserResponse,
    StudentLoginRequest,
    StudentOTPVerifyRequest,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["Auth"])
OTP_TTL_SECONDS = 300
OTP_MAX_ATTEMPTS = 5
RATE_WINDOW_SECONDS = 15 * 60


def _derive_student_name(email: str, roll_number: str) -> str:
    local_part = email.split("@", 1)[0].replace(".", " ").replace("_", " ").strip()
    if local_part and not local_part.lower().startswith(("lcb", "lcs", "lit")):
        return local_part.title()
    return f"Student {roll_number.upper()}"


def _rate_key(scope: str) -> str:
    return hmac.new(SECRET_KEY.encode(), scope.encode(), hashlib.sha256).hexdigest()


def _enforce_rate_limit(db: Session, scope: str, limit: int) -> None:
    now = datetime.utcnow()
    if secrets.randbelow(128) == 0:
        db.query(models.AuthRateLimit).filter(
            models.AuthRateLimit.window_started_at < now - timedelta(days=1)
        ).delete(synchronize_session=False)
    key = _rate_key(scope)
    record = db.query(models.AuthRateLimit).filter_by(key=key).with_for_update().first()
    if not record:
        record = models.AuthRateLimit(key=key, window_started_at=now, attempts=0)
        db.add(record)
    if record.blocked_until and record.blocked_until > now:
        retry_after = max(1, int((record.blocked_until - now).total_seconds()))
        raise HTTPException(
            status_code=429,
            detail="Too many authentication attempts. Try again later.",
            headers={"Retry-After": str(retry_after)},
        )
    if (now - record.window_started_at).total_seconds() >= RATE_WINDOW_SECONDS:
        record.window_started_at = now
        record.attempts = 0
        record.blocked_until = None
    record.attempts += 1
    if record.attempts > limit:
        record.blocked_until = now + timedelta(seconds=RATE_WINDOW_SECONDS)
        db.commit()
        raise HTTPException(
            status_code=429,
            detail="Too many authentication attempts. Try again later.",
            headers={"Retry-After": str(RATE_WINDOW_SECONDS)},
        )
    db.commit()


def _check_login_limits(db: Session, request: Request, email: str, action: str, limit: int) -> None:
    ip = request.client.host if request.client else "unknown"
    _enforce_rate_limit(db, f"{action}:email:{email}", limit)
    _enforce_rate_limit(db, f"{action}:ip:{ip}", limit * 4)


def _send_otp_email(email: str, otp: str) -> None:
    send_email(
        email,
        "Your CampusPulse verification code",
        f"Your CampusPulse verification code is {otp}. It expires in 5 minutes. "
        "If you did not request this code, you can ignore this email.",
    )


def _otp_digest(email: str, otp: str) -> str:
    return hmac.new(SECRET_KEY.encode(), f"{email}:{otp}".encode(), hashlib.sha256).hexdigest()


def _set_session_cookie(response: Response, token: str) -> None:
    secure_default = "true" if os.getenv("CAMPUSPULSE_ENV", "development").lower() == "production" else "false"
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=TOKEN_TTL_SECONDS,
        httponly=True,
        secure=os.getenv("CAMPUSPULSE_COOKIE_SECURE", secure_default).lower() == "true",
        samesite="lax",
        path="/",
    )


def _auth_user(user: models.User, roll_number: str | None = None) -> AuthUserResponse:
    return AuthUserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        roll_number=roll_number,
        verified=True,
    )


@router.post("/login")
def request_student_otp(
    payload: StudentLoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    roll_number = payload.roll_number.strip().upper()
    domain = os.getenv("CAMPUSPULSE_STUDENT_EMAIL_DOMAIN", "").strip().lower()
    if not domain:
        raise HTTPException(status_code=503, detail="Student email domain is not configured.")
    if email.rsplit("@", 1)[-1] != domain or "@" not in email or not roll_number:
        raise HTTPException(status_code=400, detail="Use your institutional email and roll number.")

    _check_login_limits(db, request, email, "student-otp", 3)
    user = db.query(models.User).filter(models.User.email == email).first()
    if user and user.role != "student":
        raise HTTPException(status_code=403, detail="This email belongs to a non-student account.")

    otp = f"{secrets.randbelow(1_000_000):06d}"
    try:
        _send_otp_email(email, otp)
    except Exception as error:
        logger.exception("Could not deliver student verification email")
        raise HTTPException(status_code=503, detail="Could not send verification email. Try again later.") from error

    challenge = db.query(models.OTPChallenge).filter_by(email=email).first()
    if not challenge:
        challenge = models.OTPChallenge(email=email, roll_number=roll_number, otp_hash="")
        db.add(challenge)
    challenge.roll_number = roll_number
    challenge.otp_hash = _otp_digest(email, otp)
    challenge.expires_at = datetime.utcnow() + timedelta(seconds=OTP_TTL_SECONDS)
    challenge.attempts = 0
    challenge.created_at = datetime.utcnow()
    db.commit()
    return {"success": True, "message": f"Verification code sent to {email}"}


@router.post("/verify")
def verify_student_otp(
    payload: StudentOTPVerifyRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    roll_number = payload.roll_number.strip().upper()
    otp = payload.otp.strip()
    _check_login_limits(db, request, email, "student-verify", 5)

    challenge = db.query(models.OTPChallenge).filter_by(email=email).with_for_update().first()
    now = datetime.utcnow()
    if not challenge or challenge.expires_at < now or challenge.attempts >= OTP_MAX_ATTEMPTS:
        if challenge:
            db.delete(challenge)
            db.commit()
        raise HTTPException(status_code=400, detail="Verification code expired. Please request a new one.")

    expected_digest = _otp_digest(email, otp)
    if challenge.roll_number != roll_number or not hmac.compare_digest(challenge.otp_hash, expected_digest):
        challenge.attempts += 1
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid verification code.")

    user = db.query(models.User).filter_by(email=email).first()
    if not user:
        user = models.User(name=_derive_student_name(email, roll_number), email=email, role="student")
        db.add(user)
        db.flush()
    if user.role != "student":
        raise HTTPException(status_code=403, detail="This email belongs to a non-student account.")

    db.delete(challenge)
    db.commit()
    token = create_access_token(db, user.id, user.role, user.email)
    _set_session_cookie(response, token)
    return {"user": _auth_user(user, roll_number)}


@router.post("/admin/login")
def admin_login(
    payload: AdminLoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    _check_login_limits(db, request, email, "admin-login", 5)
    configured_password = os.getenv("CAMPUSPULSE_ADMIN_PASSWORD")
    if not configured_password or len(configured_password) < 12 or "replace-with" in configured_password.lower():
        raise HTTPException(status_code=503, detail="Admin password must be configured with at least 12 characters.")
    user = db.query(models.User).filter_by(email=email, role="admin").first()
    password_matches = hmac.compare_digest(payload.password, configured_password)
    if not user or not password_matches:
        raise HTTPException(status_code=401, detail="Invalid admin email or password.")

    token = create_access_token(db, user.id, user.role, user.email)
    _set_session_cookie(response, token)
    return {"user": _auth_user(user)}


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    token = get_token_from_request(request)
    payload = decode_access_token(token) if token else None
    if payload:
        session = db.query(models.AuthSession).filter_by(id=payload["sid"]).first()
        if session and session.revoked_at is None:
            session.revoked_at = datetime.utcnow()
            db.commit()
    secure_default = "true" if os.getenv("CAMPUSPULSE_ENV", "development").lower() == "production" else "false"
    response.delete_cookie(
        SESSION_COOKIE_NAME,
        path="/",
        httponly=True,
        secure=os.getenv("CAMPUSPULSE_COOKIE_SECURE", secure_default).lower() == "true",
        samesite="lax",
    )


@router.get("/me", response_model=AuthUserResponse)
def get_me(user: models.User = Depends(get_current_user)):
    return _auth_user(user)
