from datetime import datetime, timezone
from pathlib import Path
import uuid
from flask import Blueprint, current_app, g, jsonify, request
from werkzeug.utils import secure_filename
from models import ExtractedSkill, Resume, StudentProfile
from services.auth_service import token_required
from services.resume_parser import parse_resume_file
from services.skill_utils import normalize_skill

resume_bp = Blueprint("resume", __name__, url_prefix="/api/resume")

ALLOWED_EXTENSIONS = {"pdf", "docx"}


def _get_ext(filename: str) -> str:
    if "." not in filename:
        return ""
    return filename.rsplit(".", 1)[1].lower()


@resume_bp.post("/upload")
@token_required
def upload_resume():
    if "file" not in request.files:
        return jsonify({"error": "No file part provided in the upload request."}), 400

    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"error": "Please select a PDF or DOCX file to upload."}), 400

    original_filename = secure_filename(file.filename)
    ext = _get_ext(original_filename)
    if ext not in ALLOWED_EXTENSIONS:
        return jsonify({"error": "Only PDF and DOCX resume files are supported."}), 400

    upload_dir = Path(current_app.config["UPLOAD_FOLDER"])
    upload_dir.mkdir(parents=True, exist_ok=True)

    stored_filename = f"user_{g.current_user.id}_{uuid.uuid4().hex}.{ext}"
    file_path = upload_dir / stored_filename
    file.save(str(file_path))
    file_size = file_path.stat().st_size

    db = g.db
    # Clean up older uploaded files on disk when replacing resume
    previous_resumes = db.query(Resume).filter_by(user_id=g.current_user.id).all()
    for prev in previous_resumes:
        old_path = upload_dir / prev.stored_filename
        if old_path.exists():
            try:
                old_path.unlink()
            except OSError:
                pass
        db.delete(prev)

    resume = Resume(
        user_id=g.current_user.id,
        original_filename=original_filename,
        stored_filename=stored_filename,
        file_type=ext,
        file_size_bytes=file_size,
        status="uploaded",
    )
    db.add(resume)
    db.commit()

    return jsonify(
        {
            "message": "Resume uploaded successfully.",
            "resume": resume.to_dict(),
        }
    ), 201


@resume_bp.post("/analyze")
@token_required
def analyze_resume():
    db = g.db
    data = request.get_json(silent=True) or {}
    resume_id = data.get("resume_id")

    query = db.query(Resume).filter_by(user_id=g.current_user.id)
    if resume_id:
        resume = query.filter_by(id=resume_id).first()
    else:
        resume = query.order_by(Resume.uploaded_at.desc()).first()

    if not resume:
        return jsonify({"error": "No uploaded resume found. Please upload a PDF or DOCX resume first."}), 404

    file_path = Path(current_app.config["UPLOAD_FOLDER"]) / resume.stored_filename
    if not file_path.exists():
        return jsonify({"error": "Uploaded resume file is missing on server. Please re-upload."}), 404

    try:
        raw_text, parsed_data = parse_resume_file(str(file_path), resume.file_type)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 422
    except Exception as exc:
        return jsonify({"error": f"Failed to parse resume document: {exc}"}), 500

    resume.raw_text = raw_text
    resume.parsed_data = parsed_data
    resume.status = "analyzed"
    resume.analyzed_at = datetime.now(timezone.utc)

    # Replace extracted skills linked to this user/resume
    db.query(ExtractedSkill).filter_by(user_id=g.current_user.id).delete()
    for skill in parsed_data.get("extracted_skills_detailed", []):
        db.add(
            ExtractedSkill(
                user_id=g.current_user.id,
                resume_id=resume.id,
                skill_name=skill["skill_name"],
                category=skill["category"],
                source="resume",
                confidence=skill.get("confidence", 0.9),
                is_verified=True,
            )
        )

    db.commit()
    return jsonify(
        {
            "message": "Resume analyzed successfully.",
            "resume": resume.to_dict(),
            "extracted_skills": [
                s.to_dict()
                for s in db.query(ExtractedSkill).filter_by(user_id=g.current_user.id).all()
            ],
        }
    ), 200


@resume_bp.get("/results")
@token_required
def get_resume_results():
    db = g.db
    resume = (
        db.query(Resume)
        .filter_by(user_id=g.current_user.id)
        .order_by(Resume.uploaded_at.desc())
        .first()
    )
    if not resume:
        return jsonify({"resume": None, "extracted_skills": []}), 200

    skills = db.query(ExtractedSkill).filter_by(user_id=g.current_user.id).all()
    return jsonify(
        {
            "resume": resume.to_dict(),
            "extracted_skills": [s.to_dict() for s in skills],
        }
    ), 200


@resume_bp.put("/skills")
@token_required
def save_reviewed_skills():
    data = request.get_json(silent=True) or {}
    programming_languages = data.get("programming_languages", [])
    technical_skills = data.get("technical_skills", [])
    frameworks_and_tools = data.get("frameworks_and_tools", [])

    if not any(isinstance(lst, list) for lst in [programming_languages, technical_skills, frameworks_and_tools]):
        return jsonify({"error": "Invalid skills payload."}), 400

    db = g.db
    resume = (
        db.query(Resume)
        .filter_by(user_id=g.current_user.id)
        .order_by(Resume.uploaded_at.desc())
        .first()
    )

    def clean_list(items):
        seen = set()
        out = []
        for x in items or []:
            norm = normalize_skill(str(x))
            if norm and norm.lower() not in seen:
                seen.add(norm.lower())
                out.append(norm)
        return out

    langs_clean = clean_list(programming_languages)
    tech_clean = clean_list(technical_skills)
    tools_clean = clean_list(frameworks_and_tools)

    db.query(ExtractedSkill).filter_by(user_id=g.current_user.id).delete()

    for name in langs_clean:
        db.add(
            ExtractedSkill(
                user_id=g.current_user.id,
                resume_id=resume.id if resume else None,
                skill_name=name,
                category="programming_language",
                source="resume" if resume else "manual",
                confidence=1.0,
                is_verified=True,
            )
        )
    for name in tech_clean:
        db.add(
            ExtractedSkill(
                user_id=g.current_user.id,
                resume_id=resume.id if resume else None,
                skill_name=name,
                category="technical_skill",
                source="resume" if resume else "manual",
                confidence=1.0,
                is_verified=True,
            )
        )
    for name in tools_clean:
        db.add(
            ExtractedSkill(
                user_id=g.current_user.id,
                resume_id=resume.id if resume else None,
                skill_name=name,
                category="framework_tool",
                source="resume" if resume else "manual",
                confidence=1.0,
                is_verified=True,
            )
        )

    profile = db.query(StudentProfile).filter_by(user_id=g.current_user.id).first()
    if profile:
        existing_langs = {s.lower(): s for s in (profile.programming_languages or [])}
        for l in langs_clean:
            existing_langs[l.lower()] = l
        profile.programming_languages = list(existing_langs.values())

        existing_tech = {s.lower(): s for s in (profile.technical_skills or [])}
        for t in tech_clean + tools_clean:
            existing_tech[t.lower()] = t
        profile.technical_skills = list(existing_tech.values())

    if resume and resume.parsed_data:
        updated_parsed = dict(resume.parsed_data)
        updated_parsed["programming_languages"] = langs_clean
        updated_parsed["technical_skills"] = tech_clean
        updated_parsed["frameworks_and_tools"] = tools_clean
        resume.parsed_data = updated_parsed
        resume.status = "confirmed"

    db.commit()
    return jsonify(
        {
            "message": "Reviewed skills saved to your profile.",
            "resume": resume.to_dict() if resume else None,
            "profile": profile.to_dict() if profile else None,
        }
    ), 200


@resume_bp.delete("")
@token_required
def delete_resume():
    db = g.db
    upload_dir = Path(current_app.config["UPLOAD_FOLDER"])
    resumes = db.query(Resume).filter_by(user_id=g.current_user.id).all()
    for r in resumes:
        p = upload_dir / r.stored_filename
        if p.exists():
            try:
                p.unlink()
            except OSError:
                pass
        db.delete(r)
    db.query(ExtractedSkill).filter_by(user_id=g.current_user.id, source="resume").delete()
    db.commit()
    return jsonify({"message": "Resume removed successfully."}), 200
