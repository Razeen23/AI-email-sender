from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Response

from backend.deps import require_admin, set_admin_session_cookie, set_session_cookie
from backend.models.schemas import ClientDetailOut, ClientSummaryOut, DisableIn, UserOut
from backend.repositories import users_repo
from backend.security import SESSION_COOKIE
from backend.services import admin_service, auth_service

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/clients", response_model=list[ClientSummaryOut])
def list_clients(admin: dict = Depends(require_admin)):
    return admin_service.list_clients()


@router.get("/clients/{client_id}", response_model=ClientDetailOut)
def client_detail(client_id: str, admin: dict = Depends(require_admin)):
    try:
        return admin_service.client_detail(client_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/clients/{client_id}/disabled", response_model=ClientSummaryOut)
def set_disabled(client_id: str, body: DisableIn, admin: dict = Depends(require_admin)):
    try:
        return admin_service.set_disabled(admin, client_id, body.disabled)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/clients/{client_id}/impersonate", response_model=UserOut)
def impersonate(client_id: str, request: Request, response: Response, admin: dict = Depends(require_admin)):
    try:
        token = auth_service.impersonate(admin, client_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    set_admin_session_cookie(response, request.cookies.get(SESSION_COOKIE, ""))
    set_session_cookie(response, token)
    client = users_repo.get_by_id(client_id)
    return {**users_repo.public_user(client), "impersonated_by": admin["email"]}
