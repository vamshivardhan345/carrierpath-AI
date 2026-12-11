from flask import Blueprint, g, jsonify, request
from models import SkillGapReport
from services.auth_service import token_required
from services.skill_gap_service import compute_skill_gap_report

skills_bp = Blueprint("skills", __name__, url_prefix="/api/skills")


@skills_bp.post("/analyze")
@token_required
def analyze_skill_gap():
    data = request.get_json(silent=True) or {}
    job_role_id = data.get("job_role_id")
    if not job_role_id:
        return jsonify({"error": "Please select a target career role."}), 400

    try:
        job_role_id_int = int(job_role_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid job_role_id."}), 400

    try:
        report = compute_skill_gap_report(g.db, g.current_user.id, job_role_id_int)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 404

    return jsonify({"report": report}), 200


@skills_bp.get("/gap-report")
@token_required
def get_latest_gap_report():
    db = g.db
    job_role_id = request.args.get("job_role_id")
    query = db.query(SkillGapReport).filter_by(user_id=g.current_user.id)
    if job_role_id:
        try:
            query = query.filter_by(job_role_id=int(job_role_id))
        except ValueError:
            return jsonify({"error": "Invalid job_role_id."}), 400

    report = query.order_by(SkillGapReport.created_at.desc()).first()
    return jsonify({"report": report.to_dict() if report else None}), 200
