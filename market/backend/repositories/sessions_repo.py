from __future__ import annotations

import secrets

from backend.clock import expires_in_hours_iso, expires_iso, now_iso
from backend.db import connect
from backend.repositories.users_repo import get_by_id
from backend.security import IMPERSONATION_HOURS, SESSION_DAYS


def create(user_id: str, *, impersonator_id: str | None = None) -> str:
    token = secrets.token_urlsafe(32)
    expires = expires_in_hours_iso(IMPERSONATION_HOURS) if impersonator_id else expires_iso(SESSION_DAYS)
    with connect() as conn:
        conn.execute(
            "INSERT INTO sessions (token, user_id, expires_at, impersonator_id) VALUES (?, ?, ?, ?)",
            (token, user_id, expires, impersonator_id),
        )
    return token


def session_for_token(token: str) -> dict | None:
    if not token:
        return None
    with connect() as conn:
        row = conn.execute(
            "SELECT user_id, expires_at, impersonator_id FROM sessions WHERE token = ?",
            (token,),
        ).fetchone()
        if not row:
            return None
        if row["expires_at"] <= now_iso():
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
            return None
    user = get_by_id(row["user_id"])
    if not user:
        return None
    impersonator = None
    if row["impersonator_id"]:
        impersonator = get_by_id(row["impersonator_id"])
        if not impersonator or not impersonator["is_admin"] or impersonator["is_disabled"]:
            return None
    elif user["is_disabled"]:
        return None
    return {"user": user, "impersonator": impersonator}


def user_for_token(token: str) -> dict | None:
    session = session_for_token(token)
    return session["user"] if session else None


def delete(token: str) -> None:
    if not token:
        return
    with connect() as conn:
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
