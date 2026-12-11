from flask import Blueprint, g, jsonify
from models import CareerRecommendation, JobRole
from services.auth_service import token_required
from services.career_matcher import generate_career_recommendations

careers_bp = Blueprint("careers", __name__, url_prefix="/api/careers")


@careers_bp.get("")
@token_required
def list_careers():
    db = g.db
    roles = db.query(JobRole).order_by(JobRole.id.asc()).all()
    return jsonify({"careers": [r.to_dict() for r in roles]}), 200


@careers_bp.post("/recommend")
@token_required
def recommend_careers():
    db = g.db
    recommendations = generate_career_recommendations(db, g.current_user.id)
    return jsonify(
        {
            "recommendations": recommendations,
            "has_recommendations": len(recommendations) > 0,
        }
    ), 200


@careers_bp.get("/recommendations")
@token_required
def get_saved_recommendations():
    db = g.db
    rows = (
        db.query(CareerRecommendation)
        .filter_by(user_id=g.current_user.id)
        .order_by(CareerRecommendation.match_score.desc())
        .all()
    )
    return jsonify({"recommendations": [r.to_dict() for r in rows]}), 200
