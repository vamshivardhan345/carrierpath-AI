from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
    create_engine,
)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

Base = declarative_base()


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    reset_token_hash = Column(String(255), nullable=True)
    reset_token_expires_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    profile = relationship("StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    extracted_skills = relationship("ExtractedSkill", back_populates="user", cascade="all, delete-orphan")
    career_recommendations = relationship("CareerRecommendation", back_populates="user", cascade="all, delete-orphan")
    skill_gap_reports = relationship("SkillGapReport", back_populates="user", cascade="all, delete-orphan")
    learning_roadmaps = relationship("LearningRoadmap", back_populates="user", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    college = Column(String(255), nullable=False, default="")
    degree = Column(String(120), nullable=False, default="")
    department = Column(String(120), nullable=False, default="")
    year_of_study = Column(String(50), nullable=False, default="")
    current_semester = Column(String(50), nullable=False, default="")
    cgpa = Column(Float, nullable=True)
    career_interests = Column(JSON, nullable=False, default=list)
    preferred_job_roles = Column(JSON, nullable=False, default=list)
    technical_skills = Column(JSON, nullable=False, default=list)
    programming_languages = Column(JSON, nullable=False, default=list)
    areas_of_interest = Column(JSON, nullable=False, default=list)
    learning_preferences = Column(String(255), nullable=False, default="Project-based & structured weekly plan")
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="profile")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "full_name": self.user.full_name if self.user else "",
            "email": self.user.email if self.user else "",
            "college": self.college or "",
            "degree": self.degree or "",
            "department": self.department or "",
            "year_of_study": self.year_of_study or "",
            "current_semester": self.current_semester or "",
            "cgpa": self.cgpa,
            "career_interests": self.career_interests or [],
            "preferred_job_roles": self.preferred_job_roles or [],
            "technical_skills": self.technical_skills or [],
            "programming_languages": self.programming_languages or [],
            "areas_of_interest": self.areas_of_interest or [],
            "learning_preferences": self.learning_preferences or "Project-based & structured weekly plan",
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False)
    file_type = Column(String(20), nullable=False)
    file_size_bytes = Column(Integer, nullable=False, default=0)
    raw_text = Column(Text, nullable=True)
    parsed_data = Column(JSON, nullable=True)
    status = Column(String(40), nullable=False, default="uploaded")  # uploaded | analyzed | confirmed
    uploaded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    analyzed_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="resumes")
    extracted_skills = relationship("ExtractedSkill", back_populates="resume", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "original_filename": self.original_filename,
            "file_type": self.file_type,
            "file_size_bytes": self.file_size_bytes,
            "parsed_data": self.parsed_data,
            "status": self.status,
            "uploaded_at": self.uploaded_at.isoformat() if self.uploaded_at else None,
            "analyzed_at": self.analyzed_at.isoformat() if self.analyzed_at else None,
        }


class ExtractedSkill(Base):
    __tablename__ = "extracted_skills"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=True)
    skill_name = Column(String(120), nullable=False)
    category = Column(String(60), nullable=False, default="technical_skill")
    source = Column(String(40), nullable=False, default="resume")  # resume | manual
    confidence = Column(Float, nullable=False, default=1.0)
    is_verified = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="extracted_skills")
    resume = relationship("Resume", back_populates="extracted_skills")

    def to_dict(self):
        return {
            "id": self.id,
            "skill_name": self.skill_name,
            "category": self.category,
            "source": self.source,
            "confidence": self.confidence,
            "is_verified": self.is_verified,
        }


class JobRole(Base):
    __tablename__ = "job_roles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    title = Column(String(150), unique=True, nullable=False)
    description = Column(Text, nullable=False)
    recommended_branches = Column(JSON, nullable=False, default=list)
    tools_and_frameworks = Column(JSON, nullable=False, default=list)

    required_skills = relationship("RequiredSkill", back_populates="job_role", cascade="all, delete-orphan")
    recommendations = relationship("CareerRecommendation", back_populates="job_role", cascade="all, delete-orphan")
    skill_gap_reports = relationship("SkillGapReport", back_populates="job_role", cascade="all, delete-orphan")
    roadmaps = relationship("LearningRoadmap", back_populates="job_role", cascade="all, delete-orphan")

    def to_dict(self):
        req = [s.to_dict() for s in self.required_skills if s.is_required]
        pref = [s.to_dict() for s in self.required_skills if not s.is_required]
        return {
            "id": self.id,
            "slug": self.slug,
            "title": self.title,
            "description": self.description,
            "recommended_branches": self.recommended_branches or [],
            "tools_and_frameworks": self.tools_and_frameworks or [],
            "required_skills": req,
            "preferred_skills": pref,
        }


class RequiredSkill(Base):
    __tablename__ = "required_skills"
    __table_args__ = (UniqueConstraint("job_role_id", "skill_name", name="uq_job_role_skill"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    job_role_id = Column(Integer, ForeignKey("job_roles.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_name = Column(String(120), nullable=False)
    category = Column(String(60), nullable=False, default="technical_skill")
    weight = Column(Integer, nullable=False, default=3)
    is_required = Column(Boolean, nullable=False, default=True)

    job_role = relationship("JobRole", back_populates="required_skills")

    def to_dict(self):
        return {
            "id": self.id,
            "skill_name": self.skill_name,
            "category": self.category,
            "weight": self.weight,
            "is_required": self.is_required,
        }


class CareerRecommendation(Base):
    __tablename__ = "career_recommendations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_role_id = Column(Integer, ForeignKey("job_roles.id", ondelete="CASCADE"), nullable=False)
    match_score = Column(Float, nullable=False)
    weighted_skill_score = Column(Float, nullable=False, default=0.0)
    semantic_score = Column(Float, nullable=False, default=0.0)
    matched_skills = Column(JSON, nullable=False, default=list)
    missing_skills = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="career_recommendations")
    job_role = relationship("JobRole", back_populates="recommendations")

    def to_dict(self):
        return {
            "id": self.id,
            "job_role_id": self.job_role_id,
            "slug": self.job_role.slug if self.job_role else "",
            "title": self.job_role.title if self.job_role else "",
            "description": self.job_role.description if self.job_role else "",
            "required_skills": [s.to_dict() for s in self.job_role.required_skills if s.is_required] if self.job_role else [],
            "match_score": round(self.match_score, 1),
            "weighted_skill_score": round(self.weighted_skill_score, 1),
            "semantic_score": round(self.semantic_score, 1),
            "matched_skills": self.matched_skills or [],
            "missing_skills": self.missing_skills or [],
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class SkillGapReport(Base):
    __tablename__ = "skill_gap_reports"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_role_id = Column(Integer, ForeignKey("job_roles.id", ondelete="CASCADE"), nullable=False)
    match_percentage = Column(Float, nullable=False)
    total_required_count = Column(Integer, nullable=False)
    available_count = Column(Integer, nullable=False)
    missing_count = Column(Integer, nullable=False)
    skills_you_have = Column(JSON, nullable=False, default=list)
    missing_skills = Column(JSON, nullable=False, default=list)
    additional_skills = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="skill_gap_reports")
    job_role = relationship("JobRole", back_populates="skill_gap_reports")

    def to_dict(self):
        return {
            "id": self.id,
            "job_role_id": self.job_role_id,
            "job_role_slug": self.job_role.slug if self.job_role else "",
            "job_role_title": self.job_role.title if self.job_role else "",
            "match_percentage": round(self.match_percentage, 1),
            "total_required_count": self.total_required_count,
            "available_count": self.available_count,
            "missing_count": self.missing_count,
            "skills_you_have": self.skills_you_have or [],
            "missing_skills": self.missing_skills or [],
            "additional_skills": self.additional_skills or [],
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class LearningRoadmap(Base):
    __tablename__ = "learning_roadmaps"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_role_id = Column(Integer, ForeignKey("job_roles.id", ondelete="CASCADE"), nullable=False)
    career_goal = Column(String(150), nullable=False)
    summary = Column(Text, nullable=False, default="")
    estimated_weeks = Column(Integer, nullable=False, default=6)
    generated_by = Column(String(80), nullable=False, default="gemini-api")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="learning_roadmaps")
    job_role = relationship("JobRole", back_populates="roadmaps")
    topics = relationship(
        "RoadmapProgress",
        back_populates="roadmap",
        order_by="RoadmapProgress.week_number",
        cascade="all, delete-orphan",
    )

    def to_dict(self):
        topics_list = [t.to_dict() for t in self.topics]
        total = len(topics_list)
        completed = sum(1 for t in topics_list if t["is_completed"])
        progress_pct = round((completed / total) * 100, 1) if total > 0 else 0.0
        return {
            "id": self.id,
            "job_role_id": self.job_role_id,
            "job_role_slug": self.job_role.slug if self.job_role else "",
            "career_goal": self.career_goal,
            "summary": self.summary,
            "estimated_weeks": self.estimated_weeks,
            "generated_by": self.generated_by,
            "total_topics": total,
            "completed_topics": completed,
            "pending_topics": total - completed,
            "overall_progress": progress_pct,
            "topics": topics_list,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class RoadmapProgress(Base):
    __tablename__ = "roadmap_progress"

    id = Column(Integer, primary_key=True, autoincrement=True)
    roadmap_id = Column(Integer, ForeignKey("learning_roadmaps.id", ondelete="CASCADE"), nullable=False, index=True)
    week_number = Column(Integer, nullable=False)
    topic_name = Column(String(200), nullable=False)
    description = Column(Text, nullable=False, default="")
    learning_objectives = Column(JSON, nullable=False, default=list)
    important_concepts = Column(JSON, nullable=False, default=list)
    practical_exercises = Column(JSON, nullable=False, default=list)
    mini_project = Column(Text, nullable=False, default="")
    resources = Column(JSON, nullable=False, default=list)
    is_completed = Column(Boolean, nullable=False, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    roadmap = relationship("LearningRoadmap", back_populates="topics")

    def to_dict(self):
        return {
            "id": self.id,
            "roadmap_id": self.roadmap_id,
            "week_number": self.week_number,
            "topic_name": self.topic_name,
            "description": self.description,
            "learning_objectives": self.learning_objectives or [],
            "important_concepts": self.important_concepts or [],
            "practical_exercises": self.practical_exercises or [],
            "mini_project": self.mini_project or "",
            "resources": self.resources or [],
            "is_completed": self.is_completed,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
        }


def create_db_session_factory(database_url: str):
    connect_args = {}
    if database_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
    engine = create_engine(database_url, connect_args=connect_args, future=True)
    Base.metadata.create_all(engine)
    return engine, sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)
