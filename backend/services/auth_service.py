from datetime import datetime, timedelta, timezone
from functools import wraps
import hashlib
import secrets
import bcrypt
import jwt
from flask import current_app, g, jsonify, request
from models import User


# In-memory token blocklist for explicit logout invalidation during server lifetime
REVOKED_TOKENS = set()


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    expires = now + timedelta(hours=current_app.config["JWT_EXPIRES_HOURS"])
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "name": user.full_name,
        "iat": int(now.timestamp()),
        "exp": int(expires.timestamp()),
        "jti": secrets.token_hex(12),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")


def decode_access_token(token: str) -> dict:
    payload = jwt.decode(token, current_app.config["SECRET_KEY"], algorithms=["HS256"])
    if payload.get("jti") in REVOKED_TOKENS:
        raise jwt.InvalidTokenError("Token has been revoked")
    return payload


def revoke_token(token: str):
    try:
        payload = jwt.decode(
            token,
            current_app.config["SECRET_KEY"],
            algorithms=["HS256"],
            options={"verify_exp": False},
        )
        jti = payload.get("jti")
        if jti:
            REVOKED_TOKENS.add(jti)
    except jwt.InvalidTokenError:
        pass


def generate_reset_token() -> tuple[str, str, datetime]:
    raw_token = secrets.token_urlsafe(24)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)
    return raw_token, token_hash, expires_at


def hash_reset_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def token_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authentication required. Missing Bearer token."}), 401

        token = auth_header.split(" ", 1)[1].strip()
        if not token:
            return jsonify({"error": "Authentication required. Empty token."}), 401

        try:
            payload = decode_access_token(token)
            user_id = int(payload["sub"])
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please sign in again."}), 401
        except (jwt.InvalidTokenError, ValueError, KeyError):
            return jsonify({"error": "Invalid authentication token."}), 401

        db = g.db
        user = db.query(User).filter_by(id=user_id).first()
        if not user:
            return jsonify({"error": "User account no longer exists."}), 401

        g.current_user = user
        g.current_token = token
        return fn(*args, **kwargs)

    return wrapper
