from flask import current_app
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from models import CareerRecommendation, JobRole
from services.skill_utils import collect_student_skills, normalize_skill

_ST_MODEL = None
_ST_LOAD_FAILED = False


def _get_sentence_transformer():
    global _ST_MODEL, _ST_LOAD_FAILED
    if _ST_LOAD_FAILED:
        return None
    if not current_app.config.get("ENABLE_SEMANTIC_MODEL", True):
        return None
    if _ST_MODEL is not None:
        return _ST_MODEL
    try:
        from sentence_transformers import SentenceTransformer

        _ST_MODEL = SentenceTransformer("all-MiniLM-L6-v2")
        return _ST_MODEL
    except Exception:
        _ST_LOAD_FAILED = True
        return None


def _compute_text_similarities(student_text: str, role_texts: list[str]) -> list[float]:
    if not student_text.strip() or not role_texts:
        return [0.0 for _ in role_texts]

    # TF-IDF cosine similarity (fast, deterministic baseline)
    corpus = [student_text] + role_texts
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    tfidf_matrix = vectorizer.fit_transform(corpus)
    tfidf_sims = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

    # Optional Sentence Transformers embedding cosine similarity
    st_model = _get_sentence_transformer()
    if st_model is not None:
        try:
            embeddings = st_model.encode(corpus, normalize_embeddings=True)
            st_sims = cosine_similarity([embeddings[0]], embeddings[1:]).flatten()
            combined = [
                max(0.0, min(1.0, 0.45 * float(t) + 0.55 * float(s)))
                for t, s in zip(tfidf_sims, st_sims)
            ]
            return combined
        except Exception:
            pass

    return [max(0.0, min(1.0, float(t))) for t in tfidf_sims]


def generate_career_recommendations(db, user_id: int) -> list[dict]:
    student_ctx = collect_student_skills(db, user_id)
    student_skills_map = student_ctx["skills_map"]
    profile = student_ctx["profile"]

    roles = db.query(JobRole).order_by(JobRole.id.asc()).all()
    if not roles:
        return []

    has_student_signal = bool(
        student_skills_map
        or (profile and (profile.career_interests or profile.preferred_job_roles or profile.areas_of_interest))
        or student_ctx["projects"]
    )
    if not has_student_signal:
        return []

    role_texts = []
    for role in roles:
        req_names = [s.skill_name for s in role.required_skills if s.is_required]
        pref_names = [s.skill_name for s in role.required_skills if not s.is_required]
        role_texts.append(
            f"{role.title}. {role.description} Required skills: {', '.join(req_names)}. "
            f"Preferred skills: {', '.join(pref_names)}. Tools: {', '.join(role.tools_and_frameworks or [])}"
        )

    semantic_sims = _compute_text_similarities(student_ctx["context_text"], role_texts)

    preferred_lower = {r.lower().strip() for r in (profile.preferred_job_roles or [])} if profile else set()
    interests_lower = " ".join((profile.career_interests or []) + (profile.areas_of_interest or [])).lower() if profile else ""
    branch_lower = (profile.department or "").lower() if profile else ""

    # Clear old persisted recommendations for this user before storing fresh ones
    db.query(CareerRecommendation).filter_by(user_id=user_id).delete()

    results = []
    for idx, role in enumerate(roles):
        required = [s for s in role.required_skills if s.is_required]
        preferred = [s for s in role.required_skills if not s.is_required]

        total_req_weight = sum(s.weight for s in required) or 1
        total_pref_weight = sum(s.weight for s in preferred) or 1

        matched_required_weight = 0
        matched_pref_weight = 0
        matched_skills = []
        missing_skills = []

        for s in required:
            norm_req = normalize_skill(s.skill_name).lower()
            if norm_req in student_skills_map:
                matched_required_weight += s.weight
                matched_skills.append(s.skill_name)
            else:
                missing_skills.append(s.skill_name)

        for s in preferred:
            norm_pref = normalize_skill(s.skill_name).lower()
            if norm_pref in student_skills_map:
                matched_pref_weight += s.weight
                if s.skill_name not in matched_skills:
                    matched_skills.append(s.skill_name)

        req_ratio = matched_required_weight / total_req_weight
        pref_ratio = matched_pref_weight / total_pref_weight
        weighted_skill_pct = (0.85 * req_ratio + 0.15 * pref_ratio) * 100.0
        semantic_pct = semantic_sims[idx] * 100.0

        alignment_bonus = 0.0
        if role.title.lower() in preferred_lower:
            alignment_bonus += 8.0
        if any(word in interests_lower for word in role.title.lower().split() if len(word) > 2):
            alignment_bonus += 4.0
        if branch_lower and any(b.lower() in branch_lower or branch_lower in b.lower() for b in (role.recommended_branches or [])):
            alignment_bonus += 3.0

        final_score = min(
            99.0,
            round(0.65 * weighted_skill_pct + 0.25 * semantic_pct + alignment_bonus, 1),
        )

        rec = CareerRecommendation(
            user_id=user_id,
            job_role_id=role.id,
            match_score=final_score,
            weighted_skill_score=round(weighted_skill_pct, 1),
            semantic_score=round(semantic_pct, 1),
            matched_skills=matched_skills,
            missing_skills=missing_skills,
        )
        db.add(rec)
        results.append(rec)

    db.commit()
    results.sort(key=lambda r: r.match_score, reverse=True)
    return [r.to_dict() for r in results]
