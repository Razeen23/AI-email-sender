from __future__ import annotations

from fastapi import HTTPException, Request, Response

from backend.repositories import audit_repo, sessions_repo
from backend.security import ADMIN_SESSION_COOKIE, IMPERSONATION_HOURS, SESSION_COOKIE, SESSION_DAYS


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=SESSION_DAYS * 24 * 60 * 60,
        httponly=True,
        samesite="lax",
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(SESSION_COOKIE, path="/")


def set_admin_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        ADMIN_SESSION_COOKIE,
        token,
        max_age=IMPERSONATION_HOURS * 60 * 60,
        httponly=True,
        samesite="lax",
        path="/",
    )


def clear_admin_session_cookie(response: Response) -> None:
    response.delete_cookie(ADMIN_SESSION_COOKIE, path="/")


def _session(request: Request) -> dict:
    session = sessions_repo.session_for_token(request.cookies.get(SESSION_COOKIE, ""))
    if not session:
        raise HTTPException(status_code=401, detail="Sign in required.")
    return session


def require_user(request: Request) -> dict:
    session = _session(request)
    user = dict(session["user"])
    impersonator = session["impersonator"]
    user["impersonator_id"] = impersonator["id"] if impersonator else None
    user["impersonated_by"] = impersonator["email"] if impersonator else None
    if impersonator and request.method not in {"GET", "HEAD", "OPTIONS"}:
        audit_repo.record(impersonator["id"], user["id"], f"{request.method} {request.url.path}")
    return user


def require_admin(request: Request) -> dict:
    session = _session(request)
    user = session["user"]
    if session["impersonator"] or not user["is_admin"]:
        raise HTTPException(status_code=403, detail="Admin access only.")
    return user


def raise_value(exc: ValueError) -> None:
    raise HTTPException(status_code=400, detail=str(exc)) from exc
