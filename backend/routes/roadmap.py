from datetime import datetime, timezone
from flask import Blueprint, g, jsonify, request
from models import LearningRoadmap, RoadmapProgress
from services.auth_service import token_required
from services.roadmap_service import GeminiUnavailableError, generate_ai_roadmap

roadmap_bp = Blueprint("roadmap", __name__, url_prefix="/api/roadmap")


@roadmap_bp.post("/generate")
@token_required
def generate_roadmap():
    data = request.get_json(silent=True) or {}
    job_role_id = data.get("job_role_id")
    if not job_role_id:
        return jsonify({"error": "Please select a target career role to generate a learning roadmap."}), 400

    try:
        job_role_id_int = int(job_role_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid job_role_id."}), 400

    try:
        roadmap = generate_ai_roadmap(g.db, g.current_user.id, job_role_id_int)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 404
    except GeminiUnavailableError as exc:
        return jsonify({"error": str(exc), "code": "GEMINI_UNAVAILABLE"}), 503

    return jsonify({"message": "Learning roadmap generated successfully.", "roadmap": roadmap}), 201


@roadmap_bp.get("")
@token_required
def get_roadmap():
    db = g.db
    roadmap_id = request.args.get("roadmap_id")
    query = db.query(LearningRoadmap).filter_by(user_id=g.current_user.id)
    if roadmap_id:
        try:
            query = query.filter_by(id=int(roadmap_id))
        except ValueError:
            return jsonify({"error": "Invalid roadmap_id."}), 400

    roadmap = query.order_by(LearningRoadmap.created_at.desc()).first()
    all_roadmaps = (
        db.query(LearningRoadmap)
        .filter_by(user_id=g.current_user.id)
        .order_by(LearningRoadmap.created_at.desc())
        .all()
    )
    history = [
        {
            "id": r.id,
            "career_goal": r.career_goal,
            "job_role_id": r.job_role_id,
            "estimated_weeks": r.estimated_weeks,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in all_roadmaps
    ]
    return jsonify(
        {
            "roadmap": roadmap.to_dict() if roadmap else None,
            "history": history,
        }
    ), 200


@roadmap_bp.put("/progress")
@token_required
def update_roadmap_progress():
    data = request.get_json(silent=True) or {}
    topic_id = data.get("topic_id")
    is_completed = data.get("is_completed")

    if topic_id is None or not isinstance(is_completed, bool):
        return jsonify({"error": "topic_id and boolean is_completed are required."}), 400

    db = g.db
    topic = (
        db.query(RoadmapProgress)
        .join(LearningRoadmap, RoadmapProgress.roadmap_id == LearningRoadmap.id)
        .filter(
            RoadmapProgress.id == topic_id,
            LearningRoadmap.user_id == g.current_user.id,
        )
        .first()
    )
    if not topic:
        return jsonify({"error": "Roadmap topic not found."}), 404

    topic.is_completed = is_completed
    topic.completed_at = datetime.now(timezone.utc) if is_completed else None
    db.commit()

    roadmap = db.query(LearningRoadmap).filter_by(id=topic.roadmap_id).first()
    return jsonify(
        {
            "message": "Progress updated.",
            "roadmap": roadmap.to_dict() if roadmap else None,
        }
    ), 200
