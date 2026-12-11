import io
import json
from types import SimpleNamespace
from docx import Document
import pytest
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app


def _make_minimal_pdf(lines: list[str]) -> bytes:
    """Create a valid single-page PDF with Helvetica text streams for pdfplumber parsing tests."""
    text_ops = ["BT", "/F1 11 Tf", "50 750 Td"]
    for idx, line in enumerate(lines):
        escaped = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        if idx > 0:
            text_ops.append("0 -16 Td")
        text_ops.append(f"({escaped}) Tj")
    text_ops.append("ET")
    stream_bytes = "\n".join(text_ops).encode("latin-1", errors="replace")

    objects = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
        f"4 0 obj << /Length {len(stream_bytes)} >>\nstream\n".encode("ascii") + stream_bytes + b"\nendstream\nendobj\n",
        b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)

    xref_pos = len(pdf)
    pdf.extend(f"xref\n0 {len(offsets)}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        pdf.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    pdf.extend(f"trailer << /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii"))
    return bytes(pdf)


def _make_docx(lines: list[str]) -> bytes:
    doc = Document()
    for line in lines:
        doc.add_paragraph(line)
    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    return buf.read()


@pytest.fixture()
def client(tmp_path):
    db_path = tmp_path / "test_careerpath.db"
    upload_dir = tmp_path / "uploads"
    app = create_app(
        {
            "TESTING": True,
            "DATABASE_URL": f"sqlite:///{db_path.as_posix()}",
            "UPLOAD_FOLDER": str(upload_dir),
            "SECRET_KEY": "test-secret-key-at-least-32-bytes-long-for-hs256",
            "GEMINI_API_KEY": "",
            "ENABLE_SEMANTIC_MODEL": False,
        }
    )
    with app.test_client() as c:
        yield c


def _register_user(client, email="student@college.edu"):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": "Priya Nair",
            "email": email,
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
            "college": "NIT Trichy",
            "degree": "B.Tech",
            "branch": "Computer Science",
            "year_of_study": "3rd Year",
        },
    )
    assert res.status_code == 201, res.get_json()
    return res.get_json()["token"]


def test_auth_lifecycle_and_password_reset(client):
    token = _register_user(client, "priya@college.edu")
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.get_json()["user"]["email"] == "priya@college.edu"

    # Empty state dashboard check for new student
    dash = client.get("/api/student/dashboard", headers=headers)
    assert dash.status_code == 200
    dash_data = dash.get_json()
    assert dash_data["summary"]["resume_status"] == "Not Uploaded"
    assert dash_data["summary"]["skills_identified_count"] == 0
    assert dash_data["top_recommendations"] == []

    # Logout revokes token
    out = client.post("/api/auth/logout", headers=headers)
    assert out.status_code == 200
    assert client.get("/api/auth/me", headers=headers).status_code == 401

    # Forgot & Reset password flow
    forgot = client.post("/api/auth/forgot-password", json={"email": "priya@college.edu"})
    assert forgot.status_code == 200
    reset_token = forgot.get_json()["reset_token"]

    reset = client.post(
        "/api/auth/reset-password",
        json={
            "email": "priya@college.edu",
            "token": reset_token,
            "new_password": "NewPassword456",
            "confirm_password": "NewPassword456",
        },
    )
    assert reset.status_code == 200

    bad_login = client.post("/api/auth/login", json={"email": "priya@college.edu", "password": "StrongPassword123"})
    assert bad_login.status_code == 401

    good_login = client.post("/api/auth/login", json={"email": "priya@college.edu", "password": "NewPassword456"})
    assert good_login.status_code == 200


def test_docx_and_pdf_resume_parsing_and_matching(client):
    token = _register_user(client, "mlstudent@college.edu")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Test DOCX upload & NLP extraction
    docx_bytes = _make_docx(
        [
            "Priya Nair",
            "priya@college.edu | github.com/priyanair",
            "Education",
            "B.Tech in Computer Science, NIT Trichy, CGPA 8.9",
            "Technical Skills",
            "Python, SQL, Machine Learning, Deep Learning, PyTorch, TensorFlow, Scikit-learn, Git, Docker",
            "Projects",
            "Built an NLP resume screening engine using Python and spaCy.",
            "Internships",
            "Machine Learning Intern at Acme Labs (May 2025 - Jul 2025)",
            "Certifications",
            "AWS Certified Cloud Practitioner",
        ]
    )
    up = client.post(
        "/api/resume/upload",
        data={"file": (io.BytesIO(docx_bytes), "resume.docx")},
        content_type="multipart/form-data",
        headers=headers,
    )
    assert up.status_code == 201

    an = client.post("/api/resume/analyze", json={}, headers=headers)
    assert an.status_code == 200
    parsed = an.get_json()["resume"]["parsed_data"]
    assert "Python" in parsed["programming_languages"]
    assert "Machine Learning" in parsed["technical_skills"]
    assert "PyTorch" in parsed["frameworks_and_tools"]
    assert len(parsed["projects"]) >= 1
    assert len(parsed["internships"]) >= 1

    # Review & confirm skills
    save_skills = client.put(
        "/api/resume/skills",
        json={
            "programming_languages": ["Python", "SQL"],
            "technical_skills": ["Machine Learning", "Deep Learning", "Statistics"],
            "frameworks_and_tools": ["PyTorch", "TensorFlow", "Scikit-learn", "Git"],
        },
        headers=headers,
    )
    assert save_skills.status_code == 200

    # 2. Test PDF upload & pdfplumber parsing
    pdf_bytes = _make_minimal_pdf(
        [
            "Priya Nair",
            "priya@college.edu",
            "Skills",
            "Python, JavaScript, React, SQL, Docker, Git, REST APIs",
            "Projects",
            "Developed a full-stack web dashboard using React and Flask.",
        ]
    )
    up_pdf = client.post(
        "/api/resume/upload",
        data={"file": (io.BytesIO(pdf_bytes), "resume.pdf")},
        content_type="multipart/form-data",
        headers=headers,
    )
    assert up_pdf.status_code == 201
    an_pdf = client.post("/api/resume/analyze", json={}, headers=headers)
    assert an_pdf.status_code == 200
    pdf_parsed = an_pdf.get_json()["resume"]["parsed_data"]
    assert "React" in pdf_parsed["frameworks_and_tools"]
    assert "JavaScript" in pdf_parsed["programming_languages"]

    # 3. Career recommendations across all 10 roles
    careers = client.get("/api/careers", headers=headers)
    assert careers.status_code == 200
    assert len(careers.get_json()["careers"]) == 10

    recs = client.post("/api/careers/recommend", headers=headers)
    assert recs.status_code == 200
    rec_list = recs.get_json()["recommendations"]
    assert len(rec_list) == 10
    assert rec_list[0]["match_score"] > 0

    # 4. Skill gap report
    ml_role = next(c for c in careers.get_json()["careers"] if c["slug"] == "machine-learning-engineer")
    gap = client.post("/api/skills/analyze", json={"job_role_id": ml_role["id"]}, headers=headers)
    assert gap.status_code == 200
    report = gap.get_json()["report"]
    assert report["total_required_count"] == report["available_count"] + report["missing_count"]
    assert 0 <= report["match_percentage"] <= 100


def test_roadmap_requires_api_key_and_tracks_progress(client, monkeypatch):
    token = _register_user(client, "roadmap@college.edu")
    headers = {"Authorization": f"Bearer {token}"}

    careers = client.get("/api/careers", headers=headers).get_json()["careers"]
    ml_role = next(c for c in careers if c["slug"] == "machine-learning-engineer")

    # Without GEMINI_API_KEY, endpoint must cleanly report 503 instead of returning fake data
    missing_key_res = client.post(
        "/api/roadmap/generate",
        json={"job_role_id": ml_role["id"]},
        headers=headers,
    )
    assert missing_key_res.status_code == 503
    assert missing_key_res.get_json()["code"] == "GEMINI_UNAVAILABLE"

    # With GEMINI_API_KEY + mocked Gemini Interactions response, verify persistence & progress tracking
    client.application.config["GEMINI_API_KEY"] = "test-gemini-key"
    fake_payload = {
        "career_goal": "Machine Learning Engineer",
        "summary": "Focused 2-week plan covering Deep Learning and PyTorch.",
        "estimated_weeks": 2,
        "weeks": [
            {
                "week_number": 1,
                "topic_name": "Deep Learning Fundamentals",
                "description": "Learn neural networks, backpropagation, and activation functions.",
                "learning_objectives": ["Understand forward and backward propagation", "Train an MLP"],
                "important_concepts": ["Gradient Descent", "Backpropagation", "Loss Functions"],
                "practical_exercises": ["Implement a 2-layer neural network in NumPy"],
                "mini_project": "Digit classifier using MLP",
                "resources": [
                    {
                        "title": "Deep Learning Book",
                        "url": "https://www.deeplearningbook.org/",
                        "resource_type": "Book",
                    }
                ],
            },
            {
                "week_number": 2,
                "topic_name": "PyTorch Model Training",
                "description": "Build and evaluate neural networks using PyTorch.",
                "learning_objectives": ["Use PyTorch Dataset and DataLoader", "Train CNNs"],
                "important_concepts": ["Autograd", "nn.Module", "Optimizers"],
                "practical_exercises": ["Train an image classifier on CIFAR-10"],
                "mini_project": "End-to-end PyTorch classifier with evaluation metrics",
                "resources": [
                    {
                        "title": "PyTorch Tutorials",
                        "url": "https://pytorch.org/tutorials/",
                        "resource_type": "Documentation",
                    }
                ],
            },
        ],
    }

    class FakeInteractions:
        def create(self, **_kwargs):
            return SimpleNamespace(output_text=json.dumps(fake_payload))

    class FakeClient:
        def __init__(self, **_kwargs):
            self.interactions = FakeInteractions()

    monkeypatch.setattr("services.roadmap_service.genai.Client", FakeClient)

    gen = client.post("/api/roadmap/generate", json={"job_role_id": ml_role["id"]}, headers=headers)
    assert gen.status_code == 201
    roadmap = gen.get_json()["roadmap"]
    assert roadmap["total_topics"] == 2
    assert roadmap["overall_progress"] == 0.0

    first_topic_id = roadmap["topics"][0]["id"]
    upd = client.put(
        "/api/roadmap/progress",
        json={"topic_id": first_topic_id, "is_completed": True},
        headers=headers,
    )
    assert upd.status_code == 200
    updated_rm = upd.get_json()["roadmap"]
    assert updated_rm["completed_topics"] == 1
    assert updated_rm["overall_progress"] == 50.0


def test_profile_settings_resume_delete_and_dashboard_values(client):
    token = _register_user(client, "fullflow@college.edu")
    headers = {"Authorization": f"Bearer {token}"}

    # Update profile
    prof_res = client.put(
        "/api/student/profile",
        json={
            "full_name": "Priya Nair",
            "college": "NIT Trichy",
            "degree": "B.Tech",
            "department": "Computer Science",
            "current_semester": "6th Semester",
            "cgpa": 8.75,
            "programming_languages": ["Python", "SQL"],
            "technical_skills": ["Machine Learning", "Statistics", "Git"],
            "preferred_job_roles": ["Machine Learning Engineer"],
            "career_interests": ["Applied AI"],
            "areas_of_interest": ["Deep Learning"],
        },
        headers=headers,
    )
    assert prof_res.status_code == 200
    assert prof_res.get_json()["profile"]["cgpa"] == 8.75

    # Invalid CGPA rejected
    bad_prof = client.put("/api/student/profile", json={"cgpa": 12.0}, headers=headers)
    assert bad_prof.status_code == 400

    # Recommendations & gap report
    rec_res = client.post("/api/careers/recommend", headers=headers)
    assert rec_res.status_code == 200
    top_rec = rec_res.get_json()["recommendations"][0]
    assert top_rec["title"] == "Machine Learning Engineer"

    gap_res = client.post("/api/skills/analyze", json={"job_role_id": top_rec["job_role_id"]}, headers=headers)
    assert gap_res.status_code == 200

    # Dashboard reflects real calculated values
    dash_res = client.get("/api/student/dashboard", headers=headers)
    assert dash_res.status_code == 200
    dash = dash_res.get_json()
    assert dash["summary"]["skills_identified_count"] == 5
    assert dash["summary"]["top_career_match"] == top_rec["match_score"]
    assert dash["skill_overview"]["target_role"] == "Machine Learning Engineer"

    # Settings password update
    set_res = client.put(
        "/api/auth/settings",
        json={
            "learning_preferences": "Hands-on labs",
            "current_password": "StrongPassword123",
            "new_password": "UpdatedPassword789",
            "confirm_password": "UpdatedPassword789",
        },
        headers=headers,
    )
    assert set_res.status_code == 200
    assert set_res.get_json()["profile"]["learning_preferences"] == "Hands-on labs"

    # Upload then delete resume
    docx_bytes = _make_docx(["Priya Nair", "Skills", "Python, SQL"])
    up = client.post(
        "/api/resume/upload",
        data={"file": (io.BytesIO(docx_bytes), "test.docx")},
        content_type="multipart/form-data",
        headers=headers,
    )
    assert up.status_code == 201
    del_res = client.delete("/api/resume", headers=headers)
    assert del_res.status_code == 200
    after_del = client.get("/api/resume/results", headers=headers)
    assert after_del.get_json()["resume"] is None

