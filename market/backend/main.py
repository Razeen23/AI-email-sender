from __future__ import annotations

import logging
import threading
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.controllers import admin, ai, auth, countries, health, jobs, mailbox, profile, resumes, sends, setup, stats
from backend.db import init_db
from backend.services import auth_service, resume_scan_service, retention_service

logger = logging.getLogger(__name__)


def _guard_package() -> None:
    import backend

    expected = Path(__file__).resolve().parent
    loaded = Path(backend.__file__).resolve().parent
    if loaded != expected:
        raise RuntimeError(
            f"Loaded the wrong backend package from {loaded}. Start the server from the market folder."
        )


_guard_package()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    auth_service.ensure_admin()
    stop = threading.Event()
    retention_service.start_background_purge(stop)
    resume_scan_service.start_worker(stop)
    yield
    stop.set()


app = FastAPI(title="Apply Desk API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5174", "http://127.0.0.1:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for controller in (health, auth, stats, setup, profile, countries, mailbox, ai, jobs, resumes, sends, admin):
    app.include_router(controller.router, prefix="/api")


if __name__ == "__main__":
    import uvicorn

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8001, reload=True)
