from __future__ import annotations

import sqlite3

from backend.clock import new_id, now_iso
from backend.db import connect

USER_COLUMNS = "id, email, is_admin, is_disabled, created_at, last_login_at"


def _user(row) -> dict:
    item = dict(row)
    item["is_admin"] = bool(item.get("is_admin"))
    item["is_disabled"] = bool(item.get("is_disabled"))
    return item


def create(email: str, password_hash: str, *, is_admin: bool = False) -> dict:
    user_id = new_id()
    created = now_iso()
    try:
        with connect() as conn:
            conn.execute(
                "INSERT INTO users (id, email, password_hash, is_admin, created_at) VALUES (?, ?, ?, ?, ?)",
                (user_id, email, password_hash, 1 if is_admin else 0, created),
            )
            conn.execute(
                "INSERT INTO profiles (user_id, updated_at) VALUES (?, ?)",
                (user_id, created),
            )
    except sqlite3.IntegrityError as exc:
        raise ValueError("An account with that email already exists.") from exc
    return {"id": user_id, "email": email, "is_admin": is_admin}


def get_by_email(email: str) -> dict | None:
    with connect() as conn:
        row = conn.execute(
            f"SELECT {USER_COLUMNS}, password_hash FROM users WHERE email = ?",
            (email,),
        ).fetchone()
    return _user(row) if row else None


def get_by_id(user_id: str) -> dict | None:
    with connect() as conn:
        row = conn.execute(f"SELECT {USER_COLUMNS} FROM users WHERE id = ?", (user_id,)).fetchone()
    return _user(row) if row else None


def list_clients() -> list[dict]:
    with connect() as conn:
        rows = conn.execute(
            f"SELECT {USER_COLUMNS} FROM users WHERE is_admin = 0 ORDER BY created_at DESC"
        ).fetchall()
    return [_user(row) for row in rows]


def set_admin(user_id: str, is_admin: bool) -> None:
    with connect() as conn:
        conn.execute("UPDATE users SET is_admin = ? WHERE id = ?", (1 if is_admin else 0, user_id))


def set_password(user_id: str, password_hash: str) -> None:
    with connect() as conn:
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (password_hash, user_id))
        conn.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))


def set_disabled(user_id: str, disabled: bool) -> None:
    with connect() as conn:
        conn.execute("UPDATE users SET is_disabled = ? WHERE id = ?", (1 if disabled else 0, user_id))
        if disabled:
            conn.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))


def touch_login(user_id: str) -> None:
    with connect() as conn:
        conn.execute("UPDATE users SET last_login_at = ? WHERE id = ?", (now_iso(), user_id))


def public_user(row: dict) -> dict:
    return {"id": row["id"], "email": row["email"], "is_admin": bool(row.get("is_admin"))}
