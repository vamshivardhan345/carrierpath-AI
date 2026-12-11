import json
from pathlib import Path
from models import ExtractedSkill, Resume, StudentProfile

TAXONOMY_PATH = Path(__file__).resolve().parent.parent / "data" / "skills_taxonomy.json"

_ALIAS_MAP = None


def _get_alias_map() -> dict[str, str]:
    global _ALIAS_MAP
    if _ALIAS_MAP is not None:
        return _ALIAS_MAP

    with open(TAXONOMY_PATH, "r", encoding="utf-8") as f:
        taxonomy = json.load(f)

    alias_map: dict[str, str] = {}
    for section in taxonomy.values():
        for canonical, aliases in section.items():
            alias_map[canonical.lower()] = canonical
            for alias in aliases:
                alias_map[alias.lower()] = canonical
    _ALIAS_MAP = alias_map
    return _ALIAS_MAP


def normalize_skill(skill: str) -> str:
    cleaned = (skill or "").strip()
    if not cleaned:
        return ""
    alias_map = _get_alias_map()
    return alias_map.get(cleaned.lower(), cleaned)


def collect_student_skills(db, user_id: int) -> dict:
    """Gather normalized unique student skills and contextual text from profile + verified resume data."""
    profile = db.query(StudentProfile).filter_by(user_id=user_id).first()
    extracted_rows = (
        db.query(ExtractedSkill)
        .filter_by(user_id=user_id, is_verified=True)
        .all()
    )
    latest_resume = (
        db.query(Resume)
        .filter_by(user_id=user_id)
        .order_by(Resume.uploaded_at.desc())
        .first()
    )

    skills_by_key: dict[str, str] = {}
    for row in extracted_rows:
        norm = normalize_skill(row.skill_name)
        if norm:
            skills_by_key[norm.lower()] = norm

    if profile:
        for s in (profile.technical_skills or []) + (profile.programming_languages or []):
            norm = normalize_skill(s)
            if norm:
                skills_by_key[norm.lower()] = norm

    projects = []
    if latest_resume and latest_resume.parsed_data:
        projects = latest_resume.parsed_data.get("projects", []) or []

    context_chunks = []
    if skills_by_key:
        context_chunks.append("Skills: " + ", ".join(skills_by_key.values()))
    if profile:
        if profile.department:
            context_chunks.append(f"Department: {profile.department}")
        if profile.degree:
            context_chunks.append(f"Degree: {profile.degree}")
        if profile.career_interests:
            context_chunks.append("Career interests: " + ", ".join(profile.career_interests))
        if profile.preferred_job_roles:
            context_chunks.append("Preferred roles: " + ", ".join(profile.preferred_job_roles))
        if profile.areas_of_interest:
            context_chunks.append("Areas of interest: " + ", ".join(profile.areas_of_interest))
    if projects:
        context_chunks.append("Projects: " + " | ".join(projects[:8]))

    return {
        "profile": profile,
        "latest_resume": latest_resume,
        "skills_map": skills_by_key,
        "skills_list": sorted(skills_by_key.values(), key=str.lower),
        "projects": projects,
        "context_text": "\n".join(context_chunks).strip(),
    }
