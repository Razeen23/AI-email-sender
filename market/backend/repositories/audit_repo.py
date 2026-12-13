from __future__ import annotations

from backend.clock import new_id, now_iso
from backend.db import connect


def record(admin_id: str, client_id: str, action: str) -> None:
    with connect() as conn:
        conn.execute(
            "INSERT INTO admin_audit (id, admin_id, client_id, action, created_at) VALUES (?, ?, ?, ?, ?)",
            (new_id(), admin_id, client_id, action[:300], now_iso()),
        )


def list_for_client(client_id: str, limit: int = 50) -> list[dict]:
    with connect() as conn:
        rows = conn.execute(
            """
            SELECT a.action, a.created_at, COALESCE(u.email, '') AS admin_email
            FROM admin_audit a
            LEFT JOIN users u ON u.id = a.admin_id
            WHERE a.client_id = ?
            ORDER BY a.created_at DESC
            LIMIT ?
            """,
            (client_id, limit),
        ).fetchall()
    return [dict(row) for row in rows]
