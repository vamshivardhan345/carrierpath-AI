from datetime import datetime, timezone
import re
from flask import Blueprint, current_app, g, jsonify, request
from models import StudentProfile, User
from services.auth_service import (
    create_access_token,
    generate_reset_token,
    hash_password,
    hash_reset_token,
    revoke_token,
    token_required,
    verify_password,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    confirm_password = data.get("confirm_password") or ""
    college = (data.get("college") or "").strip()
    degree = (data.get("degree") or "").strip()
    branch = (data.get("branch") or "").strip()
    year_of_study = (data.get("year_of_study") or "").strip()

    if not full_name:
        return jsonify({"error": "Full Name is required."}), 400
    if not email or not EMAIL_RE.match(email):
        return jsonify({"error": "Please enter a valid email address."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters long."}), 400
    if password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400
    if not college or not degree or not branch or not year_of_study:
        return jsonify({"error": "College Name, Degree, Branch, and Current Year of Study are required."}), 400

    db = g.db
    if db.query(User).filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(
        full_name=full_name,
        email=email,
        password_hash=hash_password(password),
    )
    db.add(user)
    db.flush()

    profile = StudentProfile(
        user_id=user.id,
        college=college,
        degree=degree,
        department=branch,
        year_of_study=year_of_study,
        current_semester="",
        career_interests=[],
        preferred_job_roles=[],
        technical_skills=[],
        programming_languages=[],
        areas_of_interest=[],
    )
    db.add(profile)
    db.commit()

    token = create_access_token(user)
    return jsonify(
        {
            "message": "Registration successful.",
            "token": token,
            "user": user.to_dict(),
            "profile": profile.to_dict(),
        }
    ), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    db = g.db
    user = db.query(User).filter_by(email=email).first()
    if not user or not verify_password(password, user.password_hash):
        return jsonify({"error": "Invalid email or password."}), 401

    token = create_access_token(user)
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    return jsonify(
        {
            "message": "Login successful.",
            "token": token,
            "user": user.to_dict(),
            "profile": profile.to_dict() if profile else None,
        }
    ), 200


@auth_bp.post("/logout")
@token_required
def logout():
    revoke_token(g.current_token)
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.get("/me")
@token_required
def me():
    db = g.db
    profile = db.query(StudentProfile).filter_by(user_id=g.current_user.id).first()
    return jsonify(
        {
            "user": g.current_user.to_dict(),
            "profile": profile.to_dict() if profile else None,
            "ai_configured": bool((current_app.config.get("GEMINI_API_KEY") or "").strip()),
        }
    ), 200


@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    if not email or not EMAIL_RE.match(email):
        return jsonify({"error": "Please enter a valid email address."}), 400

    db = g.db
    user = db.query(User).filter_by(email=email).first()
    if not user:
        return jsonify(
            {
                "message": "If an account exists for that email, a password reset token has been generated.",
                "reset_available": False,
            }
        ), 200

    raw_token, token_hash, expires_at = generate_reset_token()
    user.reset_token_hash = token_hash
    user.reset_token_expires_at = expires_at
    db.commit()

    return jsonify(
        {
            "message": "Password reset token generated. Enter this token below to set a new password (expires in 30 minutes).",
            "reset_available": True,
            "reset_token": raw_token,
        }
    ), 200


@auth_bp.post("/reset-password")
def reset_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    raw_token = (data.get("token") or "").strip()
    new_password = data.get("new_password") or ""
    confirm_password = data.get("confirm_password") or ""

    if not email or not raw_token or not new_password:
        return jsonify({"error": "Email, reset token, and new password are required."}), 400
    if len(new_password) < 8:
        return jsonify({"error": "New password must be at least 8 characters long."}), 400
    if new_password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    db = g.db
    user = db.query(User).filter_by(email=email).first()
    if not user or not user.reset_token_hash or not user.reset_token_expires_at:
        return jsonify({"error": "Invalid or expired password reset request."}), 400

    expires_at = user.reset_token_expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if datetime.now(timezone.utc) > expires_at:
        return jsonify({"error": "Reset token has expired. Please request a new one."}), 400

    if hash_reset_token(raw_token) != user.reset_token_hash:
        return jsonify({"error": "Invalid reset token."}), 400

    user.password_hash = hash_password(new_password)
    user.reset_token_hash = None
    user.reset_token_expires_at = None
    db.commit()
    return jsonify({"message": "Password updated successfully. You can now log in."}), 200


@auth_bp.put("/settings")
@token_required
def update_settings():
    data = request.get_json(silent=True) or {}
    db = g.db
    user = g.current_user

    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""
    confirm_password = data.get("confirm_password") or ""

    if new_password:
        if not current_password:
            return jsonify({"error": "Current password is required to change your password."}), 400
        if not verify_password(current_password, user.password_hash):
            return jsonify({"error": "Current password is incorrect."}), 400
        if len(new_password) < 8:
            return jsonify({"error": "New password must be at least 8 characters long."}), 400
        if new_password != confirm_password:
            return jsonify({"error": "New passwords do not match."}), 400
        user.password_hash = hash_password(new_password)

    learning_preferences = data.get("learning_preferences")
    if learning_preferences is not None:
        profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
        if profile:
            profile.learning_preferences = str(learning_preferences).strip()[:255]

    db.commit()
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    return jsonify(
        {
            "message": "Settings updated successfully.",
            "user": user.to_dict(),
            "profile": profile.to_dict() if profile else None,
        }
    ), 200
