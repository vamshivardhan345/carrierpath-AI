import json
import re
from pathlib import Path
import pdfplumber
from docx import Document
import spacy
from spacy.matcher import PhraseMatcher


TAXONOMY_PATH = Path(__file__).resolve().parent.parent / "data" / "skills_taxonomy.json"

_NLP = None
_MATCHER = None
_SKILL_META = {}


def _get_nlp_and_matcher():
    global _NLP, _MATCHER, _SKILL_META
    if _NLP is not None and _MATCHER is not None:
        return _NLP, _MATCHER, _SKILL_META

    try:
        nlp = spacy.load("en_core_web_sm")
    except OSError:
        nlp = spacy.blank("en")

    with open(TAXONOMY_PATH, "r", encoding="utf-8") as f:
        taxonomy = json.load(f)

    matcher = PhraseMatcher(nlp.vocab, attr="LOWER")
    skill_meta = {}

    category_map = {
        "programming_languages": "programming_language",
        "technical_skills": "technical_skill",
        "frameworks_and_tools": "framework_tool",
    }

    for section_key, canonical_dict in taxonomy.items():
        cat = category_map[section_key]
        for canonical_name, aliases in canonical_dict.items():
            patterns = [nlp.make_doc(alias) for alias in set([canonical_name] + aliases)]
            rule_id = f"{cat}::{canonical_name}"
            matcher.add(rule_id, patterns)
            skill_meta[rule_id] = (canonical_name, cat)

    _NLP = nlp
    _MATCHER = matcher
    _SKILL_META = skill_meta
    return _NLP, _MATCHER, _SKILL_META


def extract_text_from_file(file_path: str, file_type: str) -> str:
    ext = file_type.lower().lstrip(".")
    if ext == "pdf":
        text_parts = []
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text() or ""
                if page_text.strip():
                    text_parts.append(page_text)
        return "\n".join(text_parts).strip()
    elif ext == "docx":
        doc = Document(file_path)
        parts = []
        for para in doc.paragraphs:
            if para.text and para.text.strip():
                parts.append(para.text.strip())
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text and cell.text.strip())
                if row_text:
                    parts.append(row_text)
        return "\n".join(parts).strip()
    else:
        raise ValueError(f"Unsupported file format: {file_type}")


SECTION_PATTERNS = {
    "education": re.compile(
        r"^(education|academic background|academic qualifications|educational qualifications|academics)\b",
        re.IGNORECASE,
    ),
    "skills": re.compile(
        r"^(skills|technical skills|core competencies|technologies|skills & tools|programming languages)\b",
        re.IGNORECASE,
    ),
    "projects": re.compile(
        r"^(projects|academic projects|personal projects|key projects)\b",
        re.IGNORECASE,
    ),
    "internships": re.compile(
        r"^(internships|internship experience|industrial training|training)\b",
        re.IGNORECASE,
    ),
    "experience": re.compile(
        r"^(experience|work experience|employment history|professional experience)\b",
        re.IGNORECASE,
    ),
    "certifications": re.compile(
        r"^(certifications|certificates|licenses & certifications|courses & certifications|achievements)\b",
        re.IGNORECASE,
    ),
    "summary": re.compile(
        r"^(summary|professional summary|career objective|objective|profile|about me)\b",
        re.IGNORECASE,
    ),
}


def _split_sections(lines: list[str]) -> dict[str, list[str]]:
    sections: dict[str, list[str]] = {"header": []}
    current_section = "header"

    for raw_line in lines:
        line = raw_line.strip()
        if not line:
            continue
        cleaned_header = re.sub(r"[:\-_|\s]+$", "", line)
        matched_section = None
        if len(cleaned_header) <= 45:
            for sec_name, pattern in SECTION_PATTERNS.items():
                if pattern.match(cleaned_header):
                    matched_section = sec_name
                    break

        if matched_section:
            current_section = matched_section
            sections.setdefault(current_section, [])
        else:
            sections.setdefault(current_section, []).append(line)

    return sections


def _extract_personal_details(text: str, header_lines: list[str], nlp) -> dict:
    email_match = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    phone_match = re.search(r"(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}", text)
    github_match = re.search(r"(?:https?://)?(?:www\.)?github\.com/[A-Za-z0-9_.-]+", text, re.IGNORECASE)
    linkedin_match = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[A-Za-z0-9_.-]+", text, re.IGNORECASE)

    candidate_name = ""
    if header_lines:
        # Try spaCy PERSON entity on top header block if model has NER
        top_block = "\n".join(header_lines[:4])
        if "ner" in nlp.pipe_names:
            doc = nlp(top_block)
            for ent in doc.ents:
                if ent.label_ == "PERSON" and 2 <= len(ent.text.split()) <= 4:
                    candidate_name = ent.text.strip()
                    break
        if not candidate_name:
            for line in header_lines[:4]:
                if "@" in line or re.search(r"\d{5,}", line) or "http" in line.lower():
                    continue
                words = [w for w in line.split() if w.isalpha()]
                if 1 <= len(words) <= 4 and len(line) <= 45:
                    candidate_name = line.strip()
                    break

    return {
        "name": candidate_name,
        "email": email_match.group(0) if email_match else "",
        "phone": phone_match.group(0).strip() if phone_match else "",
        "github": github_match.group(0) if github_match else "",
        "linkedin": linkedin_match.group(0) if linkedin_match else "",
    }


def _extract_section_items(lines: list[str], fallback_text: str, keyword_pattern: re.Pattern | None = None) -> list[str]:
    if lines:
        items = []
        buffer = ""
        for line in lines:
            is_bullet = line.startswith(("•", "-", "*", "▪", "–"))
            clean_line = line.lstrip("•-*▪– ").strip()
            if not clean_line:
                continue
            if is_bullet:
                if buffer:
                    items.append(buffer)
                buffer = clean_line
            else:
                if buffer and len(clean_line) < 90 and not re.search(r"\b(20\d{2}|19\d{2})\b", clean_line):
                    buffer = f"{buffer} — {clean_line}"
                else:
                    if buffer:
                        items.append(buffer)
                    buffer = clean_line
        if buffer:
            items.append(buffer)
        return items[:12]

    if keyword_pattern:
        matched = []
        for line in fallback_text.splitlines():
            line_s = line.strip()
            if line_s and keyword_pattern.search(line_s):
                matched.append(line_s)
        return matched[:8]

    return []


def _extract_skills_with_nlp(text: str, nlp, matcher, skill_meta) -> dict[str, list[dict]]:
    doc = nlp(text)
    matches = matcher(doc)

    found: dict[str, dict] = {}
    for match_id, start, end in matches:
        rule_id = nlp.vocab.strings[match_id]
        canonical_name, category = skill_meta[rule_id]
        span_text = doc[start:end].text
        key = canonical_name.lower()
        if key not in found:
            found[key] = {
                "skill_name": canonical_name,
                "category": category,
                "matched_term": span_text,
                "confidence": 0.95,
            }

    # Explicit regex pass for symbols like C++, C#, CI/CD, TCP/IP, Node.js that tokenizers sometimes split
    symbol_patterns = [
        ("C++", "programming_language", r"(?<![A-Za-z0-9])C\+\+(?![A-Za-z0-9])"),
        ("C#", "programming_language", r"(?<![A-Za-z0-9])C#(?![A-Za-z0-9])"),
        ("C", "programming_language", r"(?:^|[,;\s/|(])C(?:[,;\s/|)]|$)"),
        ("R", "programming_language", r"(?:^|[,;\s/|(])R(?:[,;\s/|)]|$)"),
        ("CI/CD", "framework_tool", r"\bCI\s*/\s*CD\b"),
        ("TCP/IP", "technical_skill", r"\bTCP\s*/\s*IP\b"),
        ("A/B Testing", "technical_skill", r"\bA\s*/\s*B\s+Testing\b"),
        ("Node.js", "framework_tool", r"\bNode\.?js\b"),
        ("Next.js", "framework_tool", r"\bNext\.?js\b"),
        ("Express.js", "framework_tool", r"\bExpress\.?js\b"),
        ("Scikit-learn", "framework_tool", r"\b(?:scikit-learn|sklearn)\b"),
        ("OWASP Top 10", "technical_skill", r"\bOWASP(?:\s+Top\s+10)?\b"),
    ]

    for canonical_name, category, pat in symbol_patterns:
        if re.search(pat, text, re.IGNORECASE):
            key = canonical_name.lower()
            if key not in found:
                found[key] = {
                    "skill_name": canonical_name,
                    "category": category,
                    "matched_term": canonical_name,
                    "confidence": 0.92,
                }

    grouped = {
        "programming_languages": [],
        "technical_skills": [],
        "frameworks_and_tools": [],
        "all_skills": [],
    }

    for item in sorted(found.values(), key=lambda x: x["skill_name"].lower()):
        grouped["all_skills"].append(item)
        if item["category"] == "programming_language":
            grouped["programming_languages"].append(item["skill_name"])
        elif item["category"] == "framework_tool":
            grouped["frameworks_and_tools"].append(item["skill_name"])
        else:
            grouped["technical_skills"].append(item["skill_name"])

    return grouped


def parse_resume_file(file_path: str, file_type: str) -> tuple[str, dict]:
    raw_text = extract_text_from_file(file_path, file_type)
    if not raw_text:
        raise ValueError("No readable text could be extracted from the uploaded resume.")

    nlp, matcher, skill_meta = _get_nlp_and_matcher()
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
    sections = _split_sections(lines)

    personal_details = _extract_personal_details(raw_text, sections.get("header", []), nlp)
    education = _extract_section_items(
        sections.get("education", []),
        raw_text,
        re.compile(r"\b(b\.?tech|b\.?e\.?|bachelor|master|m\.?tech|b\.?sc|m\.?sc|university|college|cgpa|gpa)\b", re.I),
    )
    projects = _extract_section_items(sections.get("projects", []), raw_text)
    internships = _extract_section_items(
        sections.get("internships", []),
        raw_text,
        re.compile(r"\bintern(ship)?\b", re.I),
    )
    certifications = _extract_section_items(
        sections.get("certifications", []),
        raw_text,
        re.compile(r"\b(certified|certification|coursera|udemy|aws certified|nptel)\b", re.I),
    )
    work_experience = _extract_section_items(sections.get("experience", []), raw_text)

    skills_grouped = _extract_skills_with_nlp(raw_text, nlp, matcher, skill_meta)

    parsed_data = {
        "personal_details": personal_details,
        "educational_qualifications": education,
        "programming_languages": skills_grouped["programming_languages"],
        "technical_skills": skills_grouped["technical_skills"],
        "frameworks_and_tools": skills_grouped["frameworks_and_tools"],
        "projects": projects,
        "internships": internships,
        "certifications": certifications,
        "work_experience": work_experience,
        "extracted_skills_detailed": skills_grouped["all_skills"],
    }
    return raw_text, parsed_data
