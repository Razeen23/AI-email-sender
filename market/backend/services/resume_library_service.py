from __future__ import annotations

import re

from backend.repositories import resumes_repo
from backend.services import country_service, profile_import_service, resume_scan_service
from backend.storage import resume_file_path, resume_library_dir
from backend.textutil import clip

FILE_LIMIT = 8_000_000
MAX_PER_COUNTRY = 5


def _display_name(filename: str, extension: str) -> str:
    name = filename.replace("\\", "/").split("/")[-1]
    name = re.sub(r"[^\w.\- ()]+", "", name).strip() or f"resume.{extension}"
    if not name.lower().endswith(f".{extension}"):
        name = f"{name}.{extension}"
    return name[:180]


def _kind(filename: str, content: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf") and content.startswith(b"%PDF"):
        return "pdf"
    if lower.endswith(".docx") and content.startswith(b"PK"):
        return "docx"
    raise ValueError("Upload a PDF or a Word document (.docx).")


def list_resumes(user_id: str) -> list[dict]:
    return resumes_repo.list_for_user(user_id)


def default_resume_id(user_id: str, country_id: str | None) -> str | None:
    if not country_id:
        return None
    for resume in resumes_repo.list_for_country(user_id, country_id):
        if resume["is_default"]:
            return resume["id"]
    return None


PHRASES = [
    (re.compile(r"front[\s_-]*end", re.I), "frontend"),
    (re.compile(r"back[\s_-]*end", re.I), "backend"),
    (re.compile(r"full[\s_-]*stack", re.I), "fullstack"),
    (re.compile(r"dev[\s_-]*ops", re.I), "devops"),
    (re.compile(r"gen(erative)?[\s_-]*ai", re.I), "genai"),
    (re.compile(r"machine[\s_-]*learning", re.I), "ml"),
    (re.compile(r"react[\s_.-]*js", re.I), "react"),
    (re.compile(r"node[\s_.-]*js", re.I), "node"),
    (re.compile(r"next[\s_.-]*js", re.I), "nextjs"),
]
NOISE = {
    "resume", "cv", "final", "updated", "new", "latest", "copy", "pdf", "docx",
    "and", "the", "of", "for", "with", "in", "at", "a", "an", "to",
}
AI_WORDS = {"genai", "llm", "llms", "rag", "langchain", "ml", "nlp"}
GENERIC = {"developer", "engineer", "senior", "junior", "sr", "jr", "lead", "intern", "software", "specialist"}
FAMILIES = {
    "frontend": {"frontend", "react", "ui", "ux", "angular", "vue", "nextjs", "css"},
    "backend": {"backend", "django", "fastapi", "spring", "php", "java", "dotnet", "node", "api"},
    "fullstack": {"fullstack"},
    "devops": {"devops", "kubernetes", "sre"},
    "genai": {"genai", "ai", "llm", "ml", "rag", "langchain"},
}


def _words(text: str) -> set[str]:
    text = text or ""
    for pattern, word in PHRASES:
        text = pattern.sub(f" {word} ", text)
    words = {word for word in re.findall(r"[a-z][a-z0-9+#]*", text.lower()) if word not in NOISE}
    if words & AI_WORDS:
        words.add("ai")
    return words


def _families(words: set[str]) -> set[str]:
    return {name for name, members in FAMILIES.items() if words & members}


MATCH_SCORE = 70


def _fit(words: set[str], families: set[str], role_words: set[str], role_families: set[str]) -> int:
    if not role_families:
        return 0
    exact = families & role_families
    if not exact and "fullstack" in families and role_families & {"frontend", "backend"}:
        return 60
    if not exact:
        return 0
    extra = len(families - role_families)
    score = 90 - extra * 15
    if (words - GENERIC) & (role_words - GENERIC):
        score += 8
    return max(0, min(100, score))


def _resume_score(resume: dict, role_words: set[str], role_families: set[str]) -> tuple[int, bool]:
    """Filename first. A named file that clears 70 is kept. A generic name is judged by its header."""
    file_words = _words(resume["filename"].rsplit(".", 1)[0])
    file_families = _families(file_words)
    file_score = _fit(file_words, file_families, role_words, role_families)
    if file_families:
        return file_score, True
    header_words = _words(resume.get("target_role") or "")
    return _fit(header_words, _families(header_words), role_words, role_families), False


def best_resume_id(user_id: str, country_id: str | None, role: str, skills: str = "", description: str = "") -> str | None:
    """Match the filename first, then the resume header. A score above 70 keeps that file."""
    _ = (skills, description)
    if not country_id:
        return None
    resumes = resumes_repo.list_for_country(user_id, country_id)
    if not resumes:
        return None
    role_words = _words(role)
    role_families = _families(role_words)
    best_id = None
    best_key: tuple[int, bool, int] | None = None
    for resume in resumes:
        score, from_filename = _resume_score(resume, role_words, role_families)
        if score <= MATCH_SCORE:
            continue
        key = (score, from_filename, 1 if resume["is_default"] else 0)
        if best_key is None or key > best_key:
            best_key = key
            best_id = resume["id"]
    if best_id:
        return best_id
    return default_resume_id(user_id, country_id)


def upload(user_id: str, country_id: str, filename: str, content: bytes) -> dict:
    if len(content) > FILE_LIMIT:
        raise ValueError("Resume must be under 8 MB.")
    country = country_service.require(user_id, country_id)
    existing = resumes_repo.list_for_country(user_id, country_id)
    if len(existing) >= MAX_PER_COUNTRY:
        raise ValueError(f"You can keep up to {MAX_PER_COUNTRY} resumes for {country['label']}. Remove one before uploading another.")
    extension = _kind(filename, content)
    is_default = not any(item["is_default"] for item in existing)
    saved = resumes_repo.create(
        user_id,
        country_id=country_id,
        filename=_display_name(filename or f"resume.{extension}", extension),
        extension=extension,
        is_default=is_default,
    )
    folder = resume_library_dir(user_id)
    folder.mkdir(parents=True, exist_ok=True)
    resume_file_path(user_id, saved["id"], extension).write_bytes(content)
    _rematch(user_id)
    resume_scan_service.queue_scan(user_id, saved["id"])
    return saved


def _rematch(user_id: str) -> None:
    from backend.services import job_service

    job_service.rematch(user_id)


def update_details(user_id: str, resume_id: str, target_role: str, skills: str) -> dict:
    if not resumes_repo.get(user_id, resume_id):
        raise ValueError("That resume is not on your account.")
    resumes_repo.set_details(
        user_id,
        resume_id,
        target_role=clip(target_role, 120),
        skills=clip(skills, 1500),
        scan_status="done",
    )
    _rematch(user_id)
    updated = resumes_repo.get(user_id, resume_id)
    if not updated:
        raise ValueError("That resume is not on your account.")
    return updated


def rescan(user_id: str, resume_id: str) -> dict:
    if not resumes_repo.get(user_id, resume_id):
        raise ValueError("That resume is not on your account.")
    resume_scan_service.queue_scan(user_id, resume_id)
    updated = resumes_repo.get(user_id, resume_id)
    if not updated:
        raise ValueError("That resume is not on your account.")
    return updated


def make_default(user_id: str, resume_id: str) -> dict:
    resume = resumes_repo.get(user_id, resume_id)
    if not resume:
        raise ValueError("That resume is not on your account.")
    resumes_repo.set_default(user_id, resume["country_id"], resume_id)
    _rematch(user_id)
    updated = resumes_repo.get(user_id, resume_id)
    if not updated:
        raise ValueError("That resume is not on your account.")
    return updated


def delete(user_id: str, resume_id: str) -> None:
    resume = resumes_repo.get(user_id, resume_id)
    if not resume:
        raise ValueError("That resume is not on your account.")
    path = resume_file_path(user_id, resume_id, resume["extension"])
    resumes_repo.delete(user_id, resume_id)
    if path.exists():
        path.unlink()
    if resume["is_default"]:
        remaining = resumes_repo.list_for_country(user_id, resume["country_id"])
        if remaining:
            resumes_repo.set_default(user_id, resume["country_id"], remaining[-1]["id"])
    _rematch(user_id)


def delete_for_country(user_id: str, country_id: str) -> None:
    rows = resumes_repo.clear_for_country(user_id, country_id)
    for row in rows:
        path = resume_file_path(user_id, row["id"], row["extension"])
        if path.exists():
            path.unlink()


def file_for_download(user_id: str, resume_id: str):
    resume = resumes_repo.get(user_id, resume_id)
    if not resume:
        raise ValueError("That resume is not on your account.")
    path = resume_file_path(user_id, resume_id, resume["extension"])
    if not path.exists():
        raise ValueError("That resume file is missing.")
    media = (
        "application/pdf"
        if resume["extension"] == "pdf"
        else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    return path, resume["filename"], media


def attachment_for(user_id: str, resume_id: str) -> tuple[str, bytes]:
    resume = resumes_repo.get(user_id, resume_id)
    if not resume:
        raise ValueError("Choose a resume from this country.")
    path = resume_file_path(user_id, resume_id, resume["extension"])
    if not path.exists():
        raise ValueError("That resume file is missing.")
    return resume["filename"], path.read_bytes()


def resolve_id(user_id: str, country_id: str | None, resume_id: str, job_resume_id: str | None) -> str:
    chosen = (resume_id or job_resume_id or "").strip()
    if chosen:
        resume = resumes_repo.get(user_id, chosen)
        if not resume:
            raise ValueError("Choose a resume from this country.")
        if country_id and resume["country_id"] != country_id:
            raise ValueError("Choose a resume from this country.")
        return chosen
    fallback = default_resume_id(user_id, country_id)
    if not fallback:
        raise ValueError("Upload a resume for this country first.")
    return fallback


def fill_profile(user_id: str, resume_id: str) -> dict:
    resume = resumes_repo.get(user_id, resume_id)
    if not resume:
        raise ValueError("That resume is not on your account.")
    path = resume_file_path(user_id, resume_id, resume["extension"])
    if not path.exists():
        raise ValueError("That resume file is missing.")
    return profile_import_service.draft_from_file(resume["filename"], path.read_bytes(), user_id)
