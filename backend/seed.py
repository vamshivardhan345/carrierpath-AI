import json
from pathlib import Path
from models import JobRole, RequiredSkill


DATA_PATH = Path(__file__).resolve().parent / "data" / "job_roles.json"


def seed_job_roles(session):
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        roles_data = json.load(f)

    for role_item in roles_data:
        existing = session.query(JobRole).filter_by(slug=role_item["slug"]).first()
        if not existing:
            role = JobRole(
                slug=role_item["slug"],
                title=role_item["title"],
                description=role_item["description"],
                recommended_branches=role_item.get("recommended_branches", []),
                tools_and_frameworks=role_item.get("tools_and_frameworks", []),
            )
            session.add(role)
            session.flush()
        else:
            role = existing
            role.title = role_item["title"]
            role.description = role_item["description"]
            role.recommended_branches = role_item.get("recommended_branches", [])
            role.tools_and_frameworks = role_item.get("tools_and_frameworks", [])

        existing_skills = {
            s.skill_name.lower(): s
            for s in session.query(RequiredSkill).filter_by(job_role_id=role.id).all()
        }

        desired_names = set()
        for req in role_item.get("required_skills", []):
            key = req["name"].lower()
            desired_names.add(key)
            if key in existing_skills:
                skill_row = existing_skills[key]
                skill_row.weight = req["weight"]
                skill_row.category = req["category"]
                skill_row.is_required = True
            else:
                session.add(
                    RequiredSkill(
                        job_role_id=role.id,
                        skill_name=req["name"],
                        category=req["category"],
                        weight=req["weight"],
                        is_required=True,
                    )
                )

        for pref in role_item.get("preferred_skills", []):
            key = pref["name"].lower()
            desired_names.add(key)
            if key in existing_skills:
                skill_row = existing_skills[key]
                skill_row.weight = pref["weight"]
                skill_row.category = pref["category"]
                skill_row.is_required = False
            else:
                session.add(
                    RequiredSkill(
                        job_role_id=role.id,
                        skill_name=pref["name"],
                        category=pref["category"],
                        weight=pref["weight"],
                        is_required=False,
                    )
                )

    session.commit()
