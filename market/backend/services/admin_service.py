from __future__ import annotations

from backend.repositories import (
    audit_repo,
    countries_repo,
    mailbox_repo,
    profiles_repo,
    resumes_repo,
    sends_repo,
    uploads_repo,
    users_repo,
)
from backend.services import mailbox_service, profile_service, setup_service


def _summary(user: dict) -> dict:
    user_id = user["id"]
    profile = profiles_repo.get(user_id)
    setup = setup_service.status(user_id)
    return {
        "id": user_id,
        "email": user["email"],
        "name": profile["name"],
        "created_at": user["created_at"],
        "last_login_at": user["last_login_at"],
        "is_disabled": user["is_disabled"],
        "setup_complete": setup["complete"],
        "setup_percent": setup["percent"],
        "resume_count": len(resumes_repo.list_for_user(user_id)),
        "mailbox_connected": mailbox_repo.get(user_id) is not None,
        "sent_today": sends_repo.count_sent_today(user_id),
        "sent_total": sends_repo.status_counts(user_id).get("sent", 0),
    }


def _client(client_id: str) -> dict:
    user = users_repo.get_by_id(client_id)
    if not user or user["is_admin"]:
        raise LookupError("Client not found.")
    return user


def list_clients() -> list[dict]:
    return [_summary(user) for user in users_repo.list_clients()]


def client_detail(client_id: str) -> dict:
    user = _client(client_id)
    return {
        "client": _summary(user),
        "profile": profile_service.get_profile(client_id),
        "style": profile_service.get_style(client_id),
        "setup": setup_service.status(client_id),
        "countries": countries_repo.list_for_user(client_id),
        "resumes": resumes_repo.list_for_user(client_id),
        "mailbox": mailbox_service.get_mailbox(client_id),
        "uploads": uploads_repo.list_for_user(client_id),
        "sends": sends_repo.list_for_user(client_id, limit=200),
        "audit": audit_repo.list_for_client(client_id),
    }


def set_disabled(admin: dict, client_id: str, disabled: bool) -> dict:
    user = _client(client_id)
    users_repo.set_disabled(user["id"], disabled)
    audit_repo.record(admin["id"], client_id, "Disabled account" if disabled else "Enabled account")
    return _summary(_client(client_id))
