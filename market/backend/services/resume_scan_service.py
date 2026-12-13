from __future__ import annotations

import logging
import queue
import threading

from backend.repositories import resumes_repo
from backend.services import ai_service, document_service
from backend.storage import resume_file_path

logger = logging.getLogger(__name__)

_queue: queue.Queue[tuple[str, str]] = queue.Queue()
_worker: threading.Thread | None = None
_lock = threading.Lock()


def scan_now(user_id: str, resume_id: str) -> dict | None:
    from backend.services import job_service

    resume = resumes_repo.get(user_id, resume_id)
    if not resume:
        return None
    try:
        path = resume_file_path(user_id, resume_id, resume["extension"])
        text = document_service.read_document(resume["filename"], path.read_bytes())
        found = ai_service.scan_resume(text, user_id=user_id)
        resumes_repo.set_details(
            user_id,
            resume_id,
            target_role=found["role"],
            skills=found["skills"],
            scan_status="done",
        )
    except Exception as exc:
        logger.info("Resume scan failed for %s: %s", resume_id, exc)
        resumes_repo.set_scan_status(user_id, resume_id, "failed")
    job_service.rematch(user_id)
    return resumes_repo.get(user_id, resume_id)


def queue_scan(user_id: str, resume_id: str) -> None:
    resumes_repo.set_scan_status(user_id, resume_id, "pending")
    _queue.put((user_id, resume_id))


def _run(stop: threading.Event) -> None:
    while not stop.is_set():
        try:
            user_id, resume_id = _queue.get(timeout=1)
        except queue.Empty:
            continue
        try:
            scan_now(user_id, resume_id)
        except Exception:
            logger.exception("Resume scan crashed")
        finally:
            _queue.task_done()


def start_worker(stop: threading.Event) -> None:
    global _worker
    with _lock:
        if _worker and _worker.is_alive():
            return
        for user_id, resume_id in resumes_repo.list_pending():
            _queue.put((user_id, resume_id))
        _worker = threading.Thread(target=_run, args=(stop,), daemon=True, name="resume-scan")
        _worker.start()
