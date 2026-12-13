from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from backend.deps import require_user
from backend.models.schemas import MailboxIn, MailboxOut
from backend.services import mailbox_service

router = APIRouter(prefix="/mailbox", tags=["mailbox"])


@router.get("", response_model=MailboxOut)
def get_mailbox(user: dict = Depends(require_user)):
    return mailbox_service.get_mailbox(user["id"])


@router.put("", response_model=MailboxOut)
def save_mailbox(body: MailboxIn, user: dict = Depends(require_user)):
    try:
        return mailbox_service.save(user["id"], body)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/test-email")
def send_test_email(user: dict = Depends(require_user)):
    try:
        sent_to = mailbox_service.send_test_email(user["id"])
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, "sent_to": sent_to}


@router.post("/test", response_model=MailboxOut)
def test_mailbox(body: MailboxIn, user: dict = Depends(require_user)):
    try:
        return mailbox_service.test_connection(user["id"], body)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
