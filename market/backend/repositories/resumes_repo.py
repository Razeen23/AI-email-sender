from __future__ import annotations

from backend.clock import new_id, now_iso
from backend.db import connect

COLUMNS = "id, country_id, filename, extension, is_default, created_at, target_role, skills, scan_status"


def _row(row) -> dict:
    item = dict(row)
    item["is_default"] = bool(item["is_default"])
    return item


def list_for_user(user_id: str) -> list[dict]:
    with connect() as conn:
        rows = conn.execute(
            f"SELECT {COLUMNS} FROM resumes WHERE user_id = ? ORDER BY created_at ASC",
            (user_id,),
        ).fetchall()
    return [_row(row) for row in rows]


def list_for_country(user_id: str, country_id: str) -> list[dict]:
    with connect() as conn:
        rows = conn.execute(
            f"SELECT {COLUMNS} FROM resumes WHERE user_id = ? AND country_id = ? ORDER BY created_at ASC",
            (user_id, country_id),
        ).fetchall()
    return [_row(row) for row in rows]


def get(user_id: str, resume_id: str) -> dict | None:
    with connect() as conn:
        row = conn.execute(
            f"SELECT {COLUMNS} FROM resumes WHERE user_id = ? AND id = ?",
            (user_id, resume_id),
        ).fetchone()
    return _row(row) if row else None


def list_pending() -> list[tuple[str, str]]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT user_id, id FROM resumes WHERE scan_status = 'pending' ORDER BY created_at ASC"
        ).fetchall()
    return [(row["user_id"], row["id"]) for row in rows]


def create(user_id: str, *, country_id: str, filename: str, extension: str, is_default: bool) -> dict:
    resume_id = new_id()
    created = now_iso()
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO resumes (id, user_id, country_id, filename, extension, is_default, created_at, scan_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
            """,
            (resume_id, user_id, country_id, filename, extension, 1 if is_default else 0, created),
        )
    return {
        "id": resume_id,
        "country_id": country_id,
        "filename": filename,
        "extension": extension,
        "is_default": is_default,
        "created_at": created,
        "target_role": "",
        "skills": "",
        "scan_status": "pending",
    }


def set_details(user_id: str, resume_id: str, *, target_role: str, skills: str, scan_status: str) -> bool:
    with connect() as conn:
        cursor = conn.execute(
            "UPDATE resumes SET target_role = ?, skills = ?, scan_status = ? WHERE user_id = ? AND id = ?",
            (target_role, skills, scan_status, user_id, resume_id),
        )
    return cursor.rowcount > 0


def set_scan_status(user_id: str, resume_id: str, scan_status: str) -> None:
    with connect() as conn:
        conn.execute(
            "UPDATE resumes SET scan_status = ? WHERE user_id = ? AND id = ?",
            (scan_status, user_id, resume_id),
        )


def set_default(user_id: str, country_id: str, resume_id: str) -> None:
    with connect() as conn:
        conn.execute(
            "UPDATE resumes SET is_default = 0 WHERE user_id = ? AND country_id = ?",
            (user_id, country_id),
        )
        conn.execute(
            "UPDATE resumes SET is_default = 1 WHERE user_id = ? AND id = ?",
            (user_id, resume_id),
        )


def delete(user_id: str, resume_id: str) -> None:
    with connect() as conn:
        conn.execute("DELETE FROM resumes WHERE user_id = ? AND id = ?", (user_id, resume_id))
        conn.execute(
            "UPDATE jobs SET resume_id = NULL, resume_manual = 0 WHERE user_id = ? AND resume_id = ?",
            (user_id, resume_id),
        )


def clear_for_country(user_id: str, country_id: str) -> list[dict]:
    rows = list_for_country(user_id, country_id)
    if not rows:
        return []
    ids = [row["id"] for row in rows]
    with connect() as conn:
        conn.execute("DELETE FROM resumes WHERE user_id = ? AND country_id = ?", (user_id, country_id))
        conn.executemany(
            "UPDATE jobs SET resume_id = NULL, resume_manual = 0 WHERE user_id = ? AND resume_id = ?",
            [(user_id, resume_id) for resume_id in ids],
        )
    return rows
