-- CareerPath AI Relational Database Schema (PostgreSQL / MySQL compatible reference)

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    reset_token_hash VARCHAR(255),
    reset_token_expires_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE student_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    college VARCHAR(255) NOT NULL DEFAULT '',
    degree VARCHAR(120) NOT NULL DEFAULT '',
    department VARCHAR(120) NOT NULL DEFAULT '',
    year_of_study VARCHAR(50) NOT NULL DEFAULT '',
    current_semester VARCHAR(50) NOT NULL DEFAULT '',
    cgpa REAL,
    career_interests JSON NOT NULL,
    preferred_job_roles JSON NOT NULL,
    technical_skills JSON NOT NULL,
    programming_languages JSON NOT NULL,
    areas_of_interest JSON NOT NULL,
    learning_preferences VARCHAR(255) NOT NULL DEFAULT 'Project-based & structured weekly plan',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE resumes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL,
    file_type VARCHAR(20) NOT NULL,
    file_size_bytes INTEGER NOT NULL DEFAULT 0,
    raw_text TEXT,
    parsed_data JSON,
    status VARCHAR(40) NOT NULL DEFAULT 'uploaded',
    uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    analyzed_at TIMESTAMP
);

CREATE TABLE extracted_skills (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resume_id INTEGER REFERENCES resumes(id) ON DELETE CASCADE,
    skill_name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'technical_skill',
    source VARCHAR(40) NOT NULL DEFAULT 'resume',
    confidence REAL NOT NULL DEFAULT 1.0,
    is_verified BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE job_roles (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    recommended_branches JSON NOT NULL,
    tools_and_frameworks JSON NOT NULL
);

CREATE TABLE required_skills (
    id SERIAL PRIMARY KEY,
    job_role_id INTEGER NOT NULL REFERENCES job_roles(id) ON DELETE CASCADE,
    skill_name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'technical_skill',
    weight INTEGER NOT NULL DEFAULT 3,
    is_required BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_job_role_skill UNIQUE (job_role_id, skill_name)
);

CREATE TABLE career_recommendations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_role_id INTEGER NOT NULL REFERENCES job_roles(id) ON DELETE CASCADE,
    match_score REAL NOT NULL,
    weighted_skill_score REAL NOT NULL DEFAULT 0.0,
    semantic_score REAL NOT NULL DEFAULT 0.0,
    matched_skills JSON NOT NULL,
    missing_skills JSON NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE skill_gap_reports (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_role_id INTEGER NOT NULL REFERENCES job_roles(id) ON DELETE CASCADE,
    match_percentage REAL NOT NULL,
    total_required_count INTEGER NOT NULL,
    available_count INTEGER NOT NULL,
    missing_count INTEGER NOT NULL,
    skills_you_have JSON NOT NULL,
    missing_skills JSON NOT NULL,
    additional_skills JSON NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE learning_roadmaps (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_role_id INTEGER NOT NULL REFERENCES job_roles(id) ON DELETE CASCADE,
    career_goal VARCHAR(150) NOT NULL,
    summary TEXT NOT NULL,
    estimated_weeks INTEGER NOT NULL DEFAULT 6,
    generated_by VARCHAR(80) NOT NULL DEFAULT 'gemini-api',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE roadmap_progress (
    id SERIAL PRIMARY KEY,
    roadmap_id INTEGER NOT NULL REFERENCES learning_roadmaps(id) ON DELETE CASCADE,
    week_number INTEGER NOT NULL,
    topic_name VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    learning_objectives JSON NOT NULL,
    important_concepts JSON NOT NULL,
    practical_exercises JSON NOT NULL,
    mini_project TEXT NOT NULL,
    resources JSON NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMP
);
