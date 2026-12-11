import json
from typing import List
from flask import current_app
from google import genai
from pydantic import BaseModel, Field
from models import JobRole, LearningRoadmap, RoadmapProgress
from services.skill_gap_service import compute_skill_gap_report
from services.skill_utils import collect_student_skills


class ResourceItem(BaseModel):
    title: str = Field(description="Concise resource title.")
    url: str = Field(description="Official documentation or free high-quality learning link.")
    resource_type: str = Field(description="Documentation, Course, Tutorial, or Practice.")


class RoadmapWeekSchema(BaseModel):
    week_number: int = Field(description="Sequential week number starting at 1.")
    topic_name: str = Field(description="Focused weekly topic addressing missing skill(s).")
    description: str = Field(description="Clear 1-2 sentence overview of what the student will master.")
    learning_objectives: List[str] = Field(description="3 to 4 concrete measurable learning objectives.")
    important_concepts: List[str] = Field(description="4 to 6 key technical concepts to study.")
    practical_exercises: List[str] = Field(description="2 to 3 hands-on exercises to complete.")
    mini_project: str = Field(description="One practical mini-project applying this week's skills.")
    resources: List[ResourceItem] = Field(description="2 to 3 recommended learning resources.")


class RoadmapPlanSchema(BaseModel):
    career_goal: str = Field(description="Target career role title.")
    summary: str = Field(description="Concise personalized summary of the roadmap strategy.")
    estimated_weeks: int = Field(description="Total number of weeks in the plan.")
    weeks: List[RoadmapWeekSchema] = Field(min_length=1, description="Ordered weekly learning plan.")


class GeminiUnavailableError(RuntimeError):
    """Raised when GEMINI_API_KEY is missing or Gemini API fails."""


def _build_prompt(student_ctx: dict, role: JobRole, missing_skills: list[str], existing_skills: list[str]) -> str:
    profile = student_ctx["profile"]
    academic = {
        "degree": profile.degree if profile else "",
        "department": profile.department if profile else "",
        "year_of_study": profile.year_of_study if profile else "",
        "current_semester": profile.current_semester if profile else "",
        "cgpa": profile.cgpa if profile else None,
        "learning_preferences": profile.learning_preferences if profile else "Project-based learning",
    }

    missing_list = ", ".join(missing_skills) if missing_skills else "Advanced specialization and portfolio projects"
    existing_list = ", ".join(existing_skills) if existing_skills else "Beginner foundation"

    return (
        f"You are an expert engineering career mentor. Generate a structured weekly learning roadmap "
        f"for an engineering college student targeting the role: {role.title}.\n\n"
        f"Student Academic Profile: {json.dumps(academic)}\n"
        f"Existing Skills Already Known (DO NOT waste weeks re-teaching these basics): {existing_list}\n"
        f"Missing Required Skills to Cover: {missing_list}\n"
        f"Role Description: {role.description}\n\n"
        f"Instructions:\n"
        f"1. Create a realistic 4 to 8 week plan focused specifically on the missing skills above.\n"
        f"2. Sequence topics logically from foundational missing skills to applied integration and a capstone mini-project.\n"
        f"3. Every week must include actionable objectives, core concepts, hands-on exercises, one mini-project, and real official documentation or reputable learning URLs.\n"
        f"4. Keep descriptions concise, technical, and tailored to a college engineering student."
    )


def generate_ai_roadmap(db, user_id: int, job_role_id: int) -> dict:
    api_key = (current_app.config.get("GEMINI_API_KEY") or "").strip()
    if not api_key:
        raise GeminiUnavailableError(
            "GEMINI_API_KEY is not configured in the backend environment. "
            "Add GEMINI_API_KEY to backend/.env to generate AI-powered learning roadmaps."
        )

    role = db.query(JobRole).filter_by(id=job_role_id).first()
    if not role:
        raise ValueError("Selected job role was not found.")

    gap_report = compute_skill_gap_report(db, user_id, job_role_id)
    student_ctx = collect_student_skills(db, user_id)

    missing_skills = [s["skill_name"] for s in gap_report["missing_skills"]]
    existing_skills = [s["skill_name"] for s in gap_report["skills_you_have"]]
    prompt = _build_prompt(student_ctx, role, missing_skills, existing_skills)

    model_name = current_app.config.get("GEMINI_MODEL", "gemini-3.5-flash")
    try:
        client = genai.Client(api_key=api_key)
        interaction = client.interactions.create(
            model=model_name,
            input=prompt,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": RoadmapPlanSchema.model_json_schema(),
            },
        )
        plan = RoadmapPlanSchema.model_validate_json(interaction.output_text)
        if not plan.weeks:
            raise ValueError("Model returned an empty weekly roadmap.")
    except Exception as exc:
        raise GeminiUnavailableError(
            f"Gemini API request failed ({exc}). Please verify your GEMINI_API_KEY, model name ({model_name}), and network connectivity."
        ) from exc

    # Replace previous roadmap for user or keep latest cleanly — store new roadmap and set as latest
    roadmap = LearningRoadmap(
        user_id=user_id,
        job_role_id=role.id,
        career_goal=plan.career_goal or role.title,
        summary=plan.summary,
        estimated_weeks=len(plan.weeks) or plan.estimated_weeks,
        generated_by=model_name,
    )
    db.add(roadmap)
    db.flush()

    for idx, week in enumerate(plan.weeks, start=1):
        db.add(
            RoadmapProgress(
                roadmap_id=roadmap.id,
                week_number=week.week_number or idx,
                topic_name=week.topic_name,
                description=week.description,
                learning_objectives=week.learning_objectives,
                important_concepts=week.important_concepts,
                practical_exercises=week.practical_exercises,
                mini_project=week.mini_project,
                resources=[r.model_dump() for r in week.resources],
                is_completed=False,
            )
        )

    db.commit()
    return roadmap.to_dict()
