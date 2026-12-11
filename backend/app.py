import os
from pathlib import Path
from flask import Flask, g, jsonify
from flask_cors import CORS
from config import Config
from models import create_db_session_factory
from routes.auth import auth_bp
from routes.careers import careers_bp
from routes.resume import resume_bp
from routes.roadmap import roadmap_bp
from routes.skills import skills_bp
from routes.student import student_bp
from seed import seed_job_roles


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    Path(app.config["UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)

    origins = [o.strip() for o in app.config["CORS_ORIGINS"].split(",") if o.strip()]
    CORS(app, resources={r"/api/*": {"origins": origins}}, supports_credentials=True)

    engine, SessionLocal = create_db_session_factory(app.config["DATABASE_URL"])
    app.db_engine = engine
    app.db_session_factory = SessionLocal

    # Seed industry job roles dataset on startup
    with SessionLocal() as seed_session:
        seed_job_roles(seed_session)

    @app.before_request
    def open_db_session():
        g.db = app.db_session_factory()

    @app.teardown_request
    def close_db_session(exception=None):
        db = g.pop("db", None)
        if db is not None:
            if exception is not None:
                db.rollback()
            db.close()

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "CareerPath AI API"}), 200

    app.register_blueprint(auth_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(resume_bp)
    app.register_blueprint(careers_bp)
    app.register_blueprint(skills_bp)
    app.register_blueprint(roadmap_bp)

    @app.errorhandler(413)
    def file_too_large(_err):
        return jsonify({"error": "File exceeds the 10 MB size limit."}), 413

    return app


if __name__ == "__main__":
    application = create_app()
    port = int(os.getenv("PORT", "5001"))
    application.run(host="127.0.0.1", port=port, debug=False)
