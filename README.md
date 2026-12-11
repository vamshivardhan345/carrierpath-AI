# CareerPath AI — Career Guidance & Skill Gap Analysis Platform

**CareerPath AI** is a full-stack web application built for college students to analyze their resumes using NLP, match their profiles against industry career roles, quantify skill gaps, and generate personalized weekly learning roadmaps powered by the Google Gemini API.

---

## Architecture & Tech Stack

- **Frontend:** React.js, Vite, Tailwind CSS, Lucide React, Recharts, React Router
- **Backend:** Python, Flask REST API, SQLAlchemy ORM, PyJWT, bcrypt
- **Resume Parsing & NLP:** `pdfplumber`, `python-docx`, `spaCy`, regex skill taxonomy
- **Career Matching:** Weighted skill matching, TF-IDF cosine similarity (`scikit-learn`), Sentence Transformers (`all-MiniLM-L6-v2`)
- **AI Learning Roadmaps:** Google Gemini API (`google-genai` SDK with Pydantic structured JSON output)
- **Database:** SQLite (zero-config local default) or PostgreSQL / MySQL via `DATABASE_URL` (schema reference in `backend/schema.sql`)

---

## Project Structure

```text
├── backend/
│   ├── app.py                   # Flask app entry point & blueprint registration
│   ├── config.py                # Environment configuration
│   ├── models.py                # 10 SQLAlchemy relational models
│   ├── schema.sql               # PostgreSQL / MySQL schema reference
│   ├── seed.py                  # Industry job-role dataset seeder
│   ├── requirements.txt         # Python dependencies
│   ├── .env.example             # Environment variable template
│   ├── data/
│   │   ├── job_roles.json       # 10 industry job roles with weighted skills
│   │   └── skills_taxonomy.json # Canonical skills & alias mappings
│   ├── routes/                  # auth, student, resume, careers, skills, roadmap
│   ├── services/                # auth, resume_parser, career_matcher, skill_gap, roadmap
│   └── tests/
│       └── test_api.py          # Pytest integration suite
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js           # Vite + Tailwind + /api proxy to Flask
    └── src/
        ├── api/client.js        # Authenticated fetch client
        ├── context/AuthContext.jsx
        ├── components/          # Sidebar Layout & reusable UI components
        └── pages/               # Auth, Dashboard, Profile, Resume, Careers, Skill Gap, Roadmap, Settings
```

---

## Setup Instructions

### 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

*(Optional)* Download the English spaCy model for enhanced NER on resume headers:

```powershell
python -m spacy download en_core_web_sm
```

Create `backend/.env` from `backend/.env.example`:

```env
JWT_SECRET_KEY=replace-with-a-strong-random-secret
GEMINI_API_KEY=your-google-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash
# Optional: leave blank to use local SQLite (backend/careerpath.db)
# DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/careerpath_ai
# DATABASE_URL=mysql+pymysql://user:password@localhost:3306/careerpath_ai
```

Run the Flask API server:

```powershell
python app.py
```

The backend runs on `http://127.0.0.1:5001`.

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api/*` requests to `http://127.0.0.1:5001`.

---

## Running Tests

### Backend API & NLP Integration Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Production Build

```powershell
cd frontend
npm run build
```

---

## Gemini API Configuration Note

- `GEMINI_API_KEY` must be configured in `backend/.env` for `/api/roadmap/generate` to generate AI-powered weekly learning roadmaps.
- API keys are never exposed in frontend code. If `GEMINI_API_KEY` is missing or invalid, the backend returns HTTP `503` with clear setup instructions rather than fabricating AI responses.
