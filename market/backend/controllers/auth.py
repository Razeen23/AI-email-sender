from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from backend.deps import (
    clear_admin_session_cookie,
    clear_session_cookie,
    require_user,
    set_session_cookie,
)
from backend.models.schemas import LoginIn, RegisterIn, UserOut
from backend.repositories import users_repo
from backend.security import ADMIN_SESSION_COOKIE, SESSION_COOKIE
from backend.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut)
def register(body: RegisterIn, response: Response):
    try:
        user, token = auth_service.register(body.email, body.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    set_session_cookie(response, token)
    return user


@router.post("/login", response_model=UserOut)
def login(body: LoginIn, response: Response):
    try:
        user, token = auth_service.login(body.email, body.password)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    set_session_cookie(response, token)
    clear_admin_session_cookie(response)
    return user


@router.post("/logout")
def logout(request: Request, response: Response):
    auth_service.logout(request.cookies.get(SESSION_COOKIE, ""))
    auth_service.logout(request.cookies.get(ADMIN_SESSION_COOKIE, ""))
    clear_session_cookie(response)
    clear_admin_session_cookie(response)
    return {"ok": True}


@router.get("/me", response_model=UserOut)
def me(user: dict = Depends(require_user)):
    return user


@router.post("/stop-impersonating", response_model=UserOut)
def stop_impersonating(request: Request, response: Response):
    try:
        token = auth_service.stop_impersonating(
            request.cookies.get(SESSION_COOKIE, ""),
            request.cookies.get(ADMIN_SESSION_COOKIE, ""),
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except LookupError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    set_session_cookie(response, token)
    clear_admin_session_cookie(response)
    admin = auth_service.current(token)
    return users_repo.public_user(admin)
