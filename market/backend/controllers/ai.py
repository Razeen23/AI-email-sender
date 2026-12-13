from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from backend.deps import require_user
from backend.models.schemas import AiIn, AiModelsIn, AiModelsOut, AiOut
from backend.services import ai_settings_service

router = APIRouter(prefix="/ai", tags=["ai"])


@router.get("", response_model=AiOut)
def get_ai(user: dict = Depends(require_user)):
    return ai_settings_service.current(user["id"])


@router.put("", response_model=AiOut)
def save_ai(body: AiIn, user: dict = Depends(require_user)):
    try:
        return ai_settings_service.save(user["id"], body)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/models", response_model=AiModelsOut)
def list_models(body: AiModelsIn, user: dict = Depends(require_user)):
    try:
        return ai_settings_service.list_models(user["id"], body)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/test", response_model=AiOut)
def test_ai(body: AiIn, user: dict = Depends(require_user)):
    try:
        return ai_settings_service.test_connection(user["id"], body)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
