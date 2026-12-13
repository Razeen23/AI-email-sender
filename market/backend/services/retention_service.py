from __future__ import annotations

import logging
import threading

from backend.clock import now_iso
from backend.repositories import uploads_repo
from backend.storage import upload_file_path

logger = logging.getLogger(__name__)

PURGE_INTERVAL_SECONDS = 6 * 60 * 60


def purge_expired_uploads() -> int:
    expired = uploads_repo.list_expired(now_iso())
    for upload in expired:
        try:
            path = upload_file_path(upload["user_id"], upload["id"], upload["extension"])
            if path.exists():
                path.unlink()
        except (OSError, ValueError) as exc:
            logger.warning("Could not delete upload file %s: %s", upload["id"], exc)
        uploads_repo.delete_with_jobs(upload["id"])
    if expired:
        logger.info("Deleted %d expired spreadsheet upload(s).", len(expired))
    return len(expired)


def start_background_purge(stop: threading.Event) -> threading.Thread:
    def loop() -> None:
        while not stop.is_set():
            try:
                purge_expired_uploads()
            except Exception:
                logger.exception("Upload cleanup failed.")
            stop.wait(PURGE_INTERVAL_SECONDS)

    thread = threading.Thread(target=loop, daemon=True, name="upload-cleanup")
    thread.start()
    return thread
