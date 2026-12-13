from __future__ import annotations

from backend.clock import new_id, now_iso
from backend.db import connect

COLUMNS = (
    "id, company, role, contact_email, job_description, skills, country_id, resume_id, "
    "resume_manual, referral_name, source, created_at"
)


def _row(row) -> dict:
    item = dict(row)
    item["resume_manual"] = bool(item["resume_manual"])
    return item


def list_for_user(user_id: str, source: str = "list") -> list[dict]:
    with connect() as conn:
        rows = conn.execute(
            f"SELECT {COLUMNS} FROM jobs WHERE user_id = ? AND source = ? ORDER BY created_at DESC",
            (user_id, source),
        ).fetchall()
    return [_row(row) for row in rows]


def list_unpinned(user_id: str) -> list[dict]:
    with connect() as conn:
        rows = conn.execute(
            f"SELECT {COLUMNS} FROM jobs WHERE user_id = ? AND resume_manual = 0",
            (user_id,),
        ).fetchall()
    return [_row(row) for row in rows]


def get(user_id: str, job_id: str) -> dict | None:
    with connect() as conn:
        row = conn.execute(
            f"SELECT {COLUMNS} FROM jobs WHERE user_id = ? AND id = ?",
            (user_id, job_id),
        ).fetchone()
    return _row(row) if row else None


def create(
    user_id: str,
    *,
    company: str,
    role: str,
    contact_email: str,
    job_description: str,
    skills: str,
    country_id: str | None,
    resume_id: str | None,
    referral_name: str,
    upload_id: str | None = None,
    source: str = "list",
) -> dict:
    job_id = new_id()
    created = now_iso()
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO jobs (
              id, user_id, company, role, contact_email, job_description, skills,
              country_id, resume_id, referral_name, created_at, upload_id, source
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                job_id,
                user_id,
                company,
                role,
                contact_email,
                job_description,
                skills,
                country_id,
                resume_id,
                referral_name,
                created,
                upload_id,
                source,
            ),
        )
    return {
        "id": job_id,
        "company": company,
        "role": role,
        "contact_email": contact_email,
        "job_description": job_description,
        "skills": skills,
        "country_id": country_id,
        "resume_id": resume_id,
        "resume_manual": False,
        "referral_name": referral_name,
        "source": source,
        "created_at": created,
    }


def set_resume(user_id: str, job_id: str, resume_id: str | None, *, manual: bool = True) -> bool:
    with connect() as conn:
        cursor = conn.execute(
            "UPDATE jobs SET resume_id = ?, resume_manual = ? WHERE user_id = ? AND id = ?",
            (resume_id, 1 if manual else 0, user_id, job_id),
        )
    return cursor.rowcount > 0


def set_list_country(user_id: str, country_id: str, *, only_missing: bool) -> None:
    with connect() as conn:
        if only_missing:
            conn.execute(
                """
                UPDATE jobs SET country_id = ?
                WHERE user_id = ? AND source = 'list' AND (country_id IS NULL OR country_id = '')
                """,
                (country_id, user_id),
            )
            return
        conn.execute(
            """
            UPDATE jobs SET country_id = ?, resume_manual = 0
            WHERE user_id = ? AND source = 'list'
            """,
            (country_id, user_id),
        )


def delete_all(user_id: str, source: str = "list") -> None:
    with connect() as conn:
        conn.execute("DELETE FROM jobs WHERE user_id = ? AND source = ?", (user_id, source))


def delete(user_id: str, job_id: str) -> bool:
    with connect() as conn:
        cursor = conn.execute("DELETE FROM jobs WHERE user_id = ? AND id = ?", (user_id, job_id))
    return cursor.rowcount > 0
