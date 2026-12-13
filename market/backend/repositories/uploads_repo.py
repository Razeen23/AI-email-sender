from __future__ import annotations

from backend.clock import expires_iso, new_id, now_iso
from backend.db import connect

COLUMNS = "id, user_id, filename, extension, row_count, created_at, expires_at"


def create(user_id: str, *, filename: str, extension: str, retention_days: int) -> dict:
    upload_id = new_id()
    created = now_iso()
    expires = expires_iso(retention_days)
    with connect() as conn:
        conn.execute(
            f"INSERT INTO uploads ({COLUMNS}) VALUES (?, ?, ?, ?, 0, ?, ?)",
            (upload_id, user_id, filename, extension, created, expires),
        )
    return {
        "id": upload_id,
        "user_id": user_id,
        "filename": filename,
        "extension": extension,
        "row_count": 0,
        "created_at": created,
        "expires_at": expires,
    }


def set_row_count(upload_id: str, row_count: int) -> None:
    with connect() as conn:
        conn.execute("UPDATE uploads SET row_count = ? WHERE id = ?", (row_count, upload_id))


def list_for_user(user_id: str) -> list[dict]:
    with connect() as conn:
        rows = conn.execute(
            f"SELECT {COLUMNS} FROM uploads WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,),
        ).fetchall()
    return [dict(row) for row in rows]


def get(user_id: str, upload_id: str) -> dict | None:
    with connect() as conn:
        row = conn.execute(
            f"SELECT {COLUMNS} FROM uploads WHERE user_id = ? AND id = ?",
            (user_id, upload_id),
        ).fetchone()
    return dict(row) if row else None


def list_expired(now: str) -> list[dict]:
    with connect() as conn:
        rows = conn.execute(f"SELECT {COLUMNS} FROM uploads WHERE expires_at <= ?", (now,)).fetchall()
    return [dict(row) for row in rows]


def delete_with_jobs(upload_id: str) -> None:
    with connect() as conn:
        conn.execute("DELETE FROM jobs WHERE upload_id = ?", (upload_id,))
        conn.execute("DELETE FROM uploads WHERE id = ?", (upload_id,))
