import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Config:
    SECRET_KEY = os.getenv("JWT_SECRET_KEY") or "dev-change-this-jwt-secret-in-production-32bytes"
    JWT_EXPIRES_HOURS = int(os.getenv("JWT_EXPIRES_HOURS") or "24")
    DATABASE_URL = (
        os.getenv("DATABASE_URL")
        or f"sqlite:///{(BASE_DIR / 'careerpath.db').as_posix()}"
    )
    UPLOAD_FOLDER = str(BASE_DIR / "uploads")
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10 MB
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") or ""
    GEMINI_MODEL = os.getenv("GEMINI_MODEL") or "gemini-3.5-flash"
    CORS_ORIGINS = os.getenv("CORS_ORIGINS") or "http://localhost:5173,http://127.0.0.1:5173"
    ENABLE_SEMANTIC_MODEL = (os.getenv("ENABLE_SEMANTIC_MODEL") or "true").lower() == "true"
