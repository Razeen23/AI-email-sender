from __future__ import annotations

from fastapi import APIRouter, Depends

from backend.deps import require_user
from backend.models.schemas import SetupOut
from backend.services import setup_service

router = APIRouter(prefix="/setup", tags=["setup"])


@router.get("", response_model=SetupOut)
def get_setup(user: dict = Depends(require_user)):
    return setup_service.status(user["id"])
