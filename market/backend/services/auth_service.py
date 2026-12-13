from __future__ import annotations

import logging

from backend.paths import admin_email, admin_password
from backend.repositories import audit_repo, sessions_repo, users_repo
from backend.security import hash_password, verify_password
from backend.textutil import valid_email

logger = logging.getLogger(__name__)


def register(email: str, password: str) -> tuple[dict, str]:
    cleaned = email.strip().lower()
    if not valid_email(cleaned):
        raise ValueError("Enter a valid email address.")
    if users_repo.get_by_email(cleaned):
        raise ValueError("An account with that email already exists.")
    user = users_repo.create(cleaned, hash_password(password))
    users_repo.touch_login(user["id"])
    token = sessions_repo.create(user["id"])
    return user, token


def login(email: str, password: str) -> tuple[dict, str]:
    cleaned = email.strip().lower()
    row = users_repo.get_by_email(cleaned)
    if not row or not verify_password(password, row["password_hash"]):
        raise ValueError("Email or password is incorrect.")
    if row["is_disabled"]:
        raise ValueError("This account is disabled. Contact support.")
    users_repo.touch_login(row["id"])
    token = sessions_repo.create(row["id"])
    return users_repo.public_user(row), token


def logout(token: str) -> None:
    sessions_repo.delete(token)


def current(token: str) -> dict | None:
    return sessions_repo.user_for_token(token)


def ensure_admin() -> None:
    email = admin_email()
    password = admin_password()
    if not email or not password:
        return
    if not valid_email(email):
        logger.warning("ADMIN_EMAIL is not a valid email address. No admin account was created.")
        return
    existing = users_repo.get_by_email(email)
    if existing:
        if not existing["is_admin"]:
            users_repo.set_admin(existing["id"], True)
        if not verify_password(password, existing["password_hash"]):
            users_repo.set_password(existing["id"], hash_password(password))
        if existing["is_disabled"]:
            users_repo.set_disabled(existing["id"], False)
        return
    users_repo.create(email, hash_password(password), is_admin=True)
    logger.info("Created the admin account %s.", email)


def impersonate(admin: dict, client_id: str) -> str:
    client = users_repo.get_by_id(client_id)
    if not client:
        raise LookupError("Client not found.")
    if client["is_admin"]:
        raise ValueError("You cannot sign in as another admin.")
    if client["is_disabled"]:
        raise ValueError("Enable this account before signing in as the client.")
    audit_repo.record(admin["id"], client_id, "Signed in as client")
    return sessions_repo.create(client_id, impersonator_id=admin["id"])


def stop_impersonating(client_token: str, admin_token: str) -> str:
    session = sessions_repo.session_for_token(client_token)
    if not session or not session["impersonator"]:
        raise ValueError("You are not signed in as a client.")
    admin_session = sessions_repo.session_for_token(admin_token)
    sessions_repo.delete(client_token)
    admin = session["impersonator"]
    audit_repo.record(admin["id"], session["user"]["id"], "Returned to admin")
    if not admin_session or admin_session["impersonator"] or admin_session["user"]["id"] != admin["id"]:
        raise LookupError("Your admin session ended. Sign in again.")
    return admin_token
