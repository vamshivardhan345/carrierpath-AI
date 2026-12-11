from flask import Blueprint, g, jsonify, request
from models import (
    CareerRecommendation,
    LearningRoadmap,
    Resume,
    SkillGapReport,
    StudentProfile,
)
from services.auth_service import token_required
from services.skill_utils import collect_student_skills, normalize_skill

student_bp = Blueprint("student", __name__, url_prefix="/api/student")


def _clean_string_list(value) -> list[str]:
    if not isinstance(value, list):
        return []
    seen = set()
    cleaned = []
    for item in value:
        s = str(item).strip()
        if s and s.lower() not in seen:
            seen.add(s.lower())
            cleaned.append(s)
    return cleaned


@student_bp.get("/profile")
@token_required
def get_profile():
    db = g.db
    profile = db.query(StudentProfile).filter_by(user_id=g.current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=g.current_user.id)
        db.add(profile)
        db.commit()
    return jsonify({"profile": profile.to_dict()}), 200


@student_bp.put("/profile")
@token_required
def update_profile():
    data = request.get_json(silent=True) or {}
    db = g.db
    user = g.current_user
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    if not profile:
        profile = StudentProfile(user_id=user.id)
        db.add(profile)

    if "full_name" in data and str(data["full_name"]).strip():
        user.full_name = str(data["full_name"]).strip()[:150]

    for field in ["college", "degree", "department", "year_of_study", "current_semester", "learning_preferences"]:
        if field in data and data[field] is not None:
            setattr(profile, field, str(data[field]).strip()[:255])

    if "cgpa" in data:
        raw_cgpa = data["cgpa"]
        if raw_cgpa in (None, ""):
            profile.cgpa = None
        else:
            try:
                cgpa_val = float(raw_cgpa)
                if cgpa_val < 0 or cgpa_val > 10:
                    return jsonify({"error": "CGPA must be between 0.0 and 10.0."}), 400
                profile.cgpa = round(cgpa_val, 2)
            except (TypeError, ValueError):
                return jsonify({"error": "CGPA must be a valid number."}), 400

    if "career_interests" in data:
        profile.career_interests = _clean_string_list(data["career_interests"])
    if "preferred_job_roles" in data:
        profile.preferred_job_roles = _clean_string_list(data["preferred_job_roles"])
    if "areas_of_interest" in data:
        profile.areas_of_interest = _clean_string_list(data["areas_of_interest"])
    if "technical_skills" in data:
        profile.technical_skills = [normalize_skill(s) for s in _clean_string_list(data["technical_skills"])]
    if "programming_languages" in data:
        profile.programming_languages = [normalize_skill(s) for s in _clean_string_list(data["programming_languages"])]

    db.commit()
    return jsonify({"message": "Profile saved successfully.", "profile": profile.to_dict()}), 200


@student_bp.get("/dashboard")
@token_required
def get_dashboard():
    db = g.db
    user = g.current_user
    student_ctx = collect_student_skills(db, user.id)
    latest_resume = student_ctx["latest_resume"]
    skills_list = student_ctx["skills_list"]

    recommendations = (
        db.query(CareerRecommendation)
        .filter_by(user_id=user.id)
        .order_by(CareerRecommendation.match_score.desc())
        .all()
    )
    top_recommendations = [r.to_dict() for r in recommendations[:3]]

    latest_gap = (
        db.query(SkillGapReport)
        .filter_by(user_id=user.id)
        .order_by(SkillGapReport.created_at.desc())
        .first()
    )

    latest_roadmap = (
        db.query(LearningRoadmap)
        .filter_by(user_id=user.id)
        .order_by(LearningRoadmap.created_at.desc())
        .first()
    )

    if latest_resume:
        resume_status = latest_resume.status.capitalize()
        resume_filename = latest_resume.original_filename
    else:
        resume_status = "Not Uploaded"
        resume_filename = None

    top_career_match = top_recommendations[0]["match_score"] if top_recommendations else None
    top_career_title = top_recommendations[0]["title"] if top_recommendations else None

    if latest_gap:
        gap_data = latest_gap.to_dict()
        missing_skills_count = gap_data["missing_count"]
        skill_overview = {
            "target_role": gap_data["job_role_title"],
            "existing_skills": [s["skill_name"] for s in gap_data["skills_you_have"]],
            "missing_skills": [s["skill_name"] for s in gap_data["missing_skills"]],
            "skill_match_percentage": gap_data["match_percentage"],
            "available_count": gap_data["available_count"],
            "total_required_count": gap_data["total_required_count"],
        }
    elif top_recommendations:
        top_rec = top_recommendations[0]
        matched = top_rec["matched_skills"]
        missing = top_rec["missing_skills"]
        total_req = len(matched) + len(missing)
        pct = round((len(matched) / total_req) * 100, 1) if total_req > 0 else 0.0
        missing_skills_count = len(missing)
        skill_overview = {
            "target_role": top_rec["title"],
            "existing_skills": matched,
            "missing_skills": missing,
            "skill_match_percentage": pct,
            "available_count": len(matched),
            "total_required_count": total_req,
        }
    else:
        missing_skills_count = None
        skill_overview = None

    if latest_roadmap:
        rm = latest_roadmap.to_dict()
        learning_progress = {
            "roadmap_id": rm["id"],
            "career_goal": rm["career_goal"],
            "completed_topics": rm["completed_topics"],
            "pending_topics": rm["pending_topics"],
            "total_topics": rm["total_topics"],
            "overall_progress": rm["overall_progress"],
        }
    else:
        learning_progress = None

    return jsonify(
        {
            "student_name": user.full_name,
            "summary": {
                "resume_status": resume_status,
                "resume_filename": resume_filename,
                "skills_identified_count": len(skills_list),
                "skills_identified": skills_list,
                "top_career_match": top_career_match,
                "top_career_title": top_career_title,
                "missing_skills_count": missing_skills_count,
            },
            "top_recommendations": top_recommendations,
            "skill_overview": skill_overview,
            "learning_progress": learning_progress,
        }
    ), 200
