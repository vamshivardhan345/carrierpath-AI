from models import JobRole, SkillGapReport
from services.skill_utils import collect_student_skills, normalize_skill


def compute_skill_gap_report(db, user_id: int, job_role_id: int) -> dict:
    role = db.query(JobRole).filter_by(id=job_role_id).first()
    if not role:
        raise ValueError("Selected job role was not found.")

    student_ctx = collect_student_skills(db, user_id)
    student_skills_map = student_ctx["skills_map"]

    required = [s for s in role.required_skills if s.is_required]
    preferred = [s for s in role.required_skills if not s.is_required]

    skills_you_have = []
    missing_skills = []
    total_weight = sum(s.weight for s in required) or 1
    matched_weight = 0

    for req in sorted(required, key=lambda x: x.weight, reverse=True):
        key = normalize_skill(req.skill_name).lower()
        entry = {
            "skill_name": req.skill_name,
            "category": req.category,
            "weight": req.weight,
        }
        if key in student_skills_map:
            matched_weight += req.weight
            skills_you_have.append(entry)
        else:
            missing_skills.append(entry)

    # Additional skills: preferred skills not yet mastered + extra student skills relevant outside required list
    additional_skills = []
    required_keys = {normalize_skill(r.skill_name).lower() for r in required}

    for pref in sorted(preferred, key=lambda x: x.weight, reverse=True):
        key = normalize_skill(pref.skill_name).lower()
        additional_skills.append(
            {
                "skill_name": pref.skill_name,
                "category": pref.category,
                "weight": pref.weight,
                "already_possessed": key in student_skills_map,
                "reason": "Preferred industry skill for this role",
            }
        )

    for key, canonical in student_skills_map.items():
        if key not in required_keys and not any(
            normalize_skill(p.skill_name).lower() == key for p in preferred
        ):
            additional_skills.append(
                {
                    "skill_name": canonical,
                    "category": "transferable",
                    "weight": 1,
                    "already_possessed": True,
                    "reason": "Transferable skill from your profile",
                }
            )

    match_percentage = round((matched_weight / total_weight) * 100.0, 1)

    report = SkillGapReport(
        user_id=user_id,
        job_role_id=role.id,
        match_percentage=match_percentage,
        total_required_count=len(required),
        available_count=len(skills_you_have),
        missing_count=len(missing_skills),
        skills_you_have=skills_you_have,
        missing_skills=missing_skills,
        additional_skills=additional_skills,
    )
    db.add(report)
    db.commit()
    return report.to_dict()
