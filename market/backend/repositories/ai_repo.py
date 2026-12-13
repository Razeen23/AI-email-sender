from __future__ import annotations

from backend.clock import now_iso
from backend.db import connect


def get(user_id: str) -> dict | None:
    with connect() as conn:
        row = conn.execute("SELECT * FROM ai_settings WHERE user_id = ?", (user_id,)).fetchone()
    return dict(row) if row else None


def upsert(user_id: str, *, provider: str, model: str, api_key_encrypted: str, base_url: str) -> None:
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO ai_settings (user_id, provider, model, api_key_encrypted, base_url, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
              provider = excluded.provider,
              model = excluded.model,
              api_key_encrypted = excluded.api_key_encrypted,
              base_url = excluded.base_url,
              updated_at = excluded.updated_at
            """,
            (user_id, provider, model, api_key_encrypted, base_url, now_iso()),
        )
