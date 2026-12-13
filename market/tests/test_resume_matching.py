from __future__ import annotations

import io
import time

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.services import ai_service, resume_scan_service

PDF = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
SCANS = {
    "cv-one.pdf": {"role": "Frontend Developer", "skills": "React, TypeScript, CSS"},
    "cv-two.pdf": {"role": "Backend Developer", "skills": "Python, FastAPI, PostgreSQL"},
}


def register(email: str) -> TestClient:
    client = TestClient(app)
    response = client.post("/api/auth/register", json={"email": email, "password": "password123"})
    assert response.status_code == 200, response.text
    return client


def wait_run(client: TestClient, run_id: str) -> dict:
    last = {}
    for _ in range(200):
        last = client.get(f"/api/sends/runs/{run_id}").json()
        if last["status"] == "done":
            return last
        time.sleep(0.02)
    raise AssertionError(last)


def fake_scanning(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("backend.services.resume_scan_service.document_service.read_document", lambda filename, _content: filename)
    monkeypatch.setattr("backend.services.resume_scan_service.ai_service.scan_resume", lambda text, **_kwargs: SCANS[text])


def setup_resumes(client: TestClient) -> tuple[dict, dict]:
    country = client.post("/api/countries", json={"label": "India", "location_line": "Chennai", "phone": "+91 98765 43210"}).json()
    user_id = client.get("/api/auth/me").json()["id"]
    ids = {}
    for name in SCANS:
        saved = client.post("/api/resumes", data={"country_id": country["id"]}, files={"file": (name, PDF, "application/pdf")}).json()
        assert saved["scan_status"] == "pending"
        ids[name] = saved["id"]
    for resume_id in ids.values():
        resume_scan_service.scan_now(user_id, resume_id)
    return country, ids


def test_scanned_role_and_skills_pick_the_resume(monkeypatch: pytest.MonkeyPatch):
    fake_scanning(monkeypatch)
    client = register("scan@example.com")
    country = client.post("/api/countries", json={"label": "India", "location_line": "", "phone": ""}).json()
    early = client.post(
        "/api/jobs",
        json={"company": "Early", "role": "Python Backend Engineer", "contact_email": "a@early.example", "country_id": country["id"]},
    ).json()
    user_id = client.get("/api/auth/me").json()["id"]
    ids = {}
    for name in SCANS:
        saved = client.post("/api/resumes", data={"country_id": country["id"]}, files={"file": (name, PDF, "application/pdf")}).json()
        ids[name] = saved["id"]
    for resume_id in ids.values():
        resume_scan_service.scan_now(user_id, resume_id)

    listed = {item["filename"]: item for item in client.get("/api/resumes").json()}
    assert listed["cv-two.pdf"]["target_role"] == "Backend Developer"
    assert listed["cv-two.pdf"]["scan_status"] == "done"

    jobs = {job["company"]: job for job in client.get("/api/jobs").json()}
    assert jobs["Early"]["resume_id"] == ids["cv-two.pdf"], "jobs added before the scan are matched again"

    buffer = io.BytesIO()
    pd.DataFrame(
        [
            {"Company": "Ui", "Role": "Senior Front-End Engineer", "Email": "ui@ui.example"},
            {"Company": "Api", "Role": "Software Engineer", "Email": "api@api.example"},
        ]
    ).to_excel(buffer, index=False)
    upload = client.post(
        "/api/jobs/upload",
        files={"file": ("jobs.xlsx", buffer.getvalue(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        data={"country_id": country["id"]},
    )
    assert upload.status_code == 200, upload.text
    jobs = {job["company"]: job for job in client.get("/api/jobs").json()}
    assert jobs["Ui"]["resume_id"] == ids["cv-one.pdf"]
    assert jobs["Api"]["resume_id"] == ids["cv-one.pdf"], "a generic role with no filename or header match uses the default"
    assert early["id"] not in {job["id"] for job in jobs.values()}


def test_a_hand_picked_resume_survives_rematching(monkeypatch: pytest.MonkeyPatch):
    fake_scanning(monkeypatch)
    client = register("pinned@example.com")
    country, ids = setup_resumes(client)
    job = client.post(
        "/api/jobs",
        json={"company": "Pin", "role": "Backend Developer", "contact_email": "p@pin.example", "country_id": country["id"]},
    ).json()
    assert job["resume_id"] == ids["cv-two.pdf"]
    client.put(f"/api/jobs/{job['id']}/resume", json={"resume_id": ids["cv-one.pdf"]})
    client.put(f"/api/resumes/{ids['cv-one.pdf']}/details", json={"target_role": "Designer", "skills": "Figma"})
    jobs = {item["id"]: item for item in client.get("/api/jobs").json()}
    assert jobs[job["id"]]["resume_id"] == ids["cv-one.pdf"]


def test_edited_details_rematch_jobs(monkeypatch: pytest.MonkeyPatch):
    fake_scanning(monkeypatch)
    client = register("edit@example.com")
    country, ids = setup_resumes(client)
    job = client.post(
        "/api/jobs",
        json={"company": "Ops", "role": "DevOps Engineer", "contact_email": "o@ops.example", "country_id": country["id"]},
    ).json()
    assert job["resume_id"] == ids["cv-one.pdf"], "no match falls back to the default"
    saved = client.put(f"/api/resumes/{ids['cv-two.pdf']}/details", json={"target_role": "DevOps Engineer", "skills": "Docker"})
    assert saved.status_code == 200
    assert saved.json()["target_role"] == "DevOps Engineer"
    jobs = {item["id"]: item for item in client.get("/api/jobs").json()}
    assert jobs[job["id"]]["resume_id"] == ids["cv-two.pdf"]


def test_failed_scan_is_marked(monkeypatch: pytest.MonkeyPatch):
    client = register("failscan@example.com")
    country = client.post("/api/countries", json={"label": "India", "location_line": "", "phone": ""}).json()
    saved = client.post("/api/resumes", data={"country_id": country["id"]}, files={"file": ("x.pdf", PDF, "application/pdf")}).json()
    user_id = client.get("/api/auth/me").json()["id"]
    result = resume_scan_service.scan_now(user_id, saved["id"])
    assert result["scan_status"] == "failed"


def test_bulk_send_writes_each_email_without_a_preview(monkeypatch: pytest.MonkeyPatch):
    fake_scanning(monkeypatch)
    written: list[str] = []

    def fake_write(*, profile, country, job):
        written.append(job["company"])
        return {"subject": f"Application for {job['role']}", "body": "Hello.\nBest regards,"}

    monkeypatch.setattr("backend.services.send_service.ai_service.write_email", fake_write)
    client = register("bulk@example.com")
    country, ids = setup_resumes(client)
    client.put("/api/profile", json={"name": "Ada Lovelace", "email": "ada@example.com"})
    jobs = [
        client.post(
            "/api/jobs",
            json={"company": name, "role": "Backend Developer", "contact_email": f"hr@{name.lower()}.example", "country_id": country["id"]},
        ).json()
        for name in ("One", "Two")
    ]
    started = client.post("/api/sends", json={"dry_run": True, "items": [{"job_id": job["id"]} for job in jobs]})
    assert started.status_code == 200, started.text
    active = client.get("/api/sends/runs/active")
    assert active.status_code == 200
    run = wait_run(client, started.json()["id"])
    assert run["dry_runs"] == 2
    assert sorted(written) == ["One", "Two"]
    history = client.get("/api/sends").json()
    assert {row["subject"] for row in history} == {"Application for Backend Developer"}
    assert {row["resume_filename"] for row in history} == {"cv-two.pdf"}
    assert client.get("/api/sends/runs/active").json() is None


def test_signature_has_contact_details_and_only_given_links():
    profile = {"name": "Ada Lovelace", "email": "ada@example.com", "phone": "+44 1", "linkedin": "https://linkedin.com/in/ada", "github": "", "portfolio": ""}
    country = {"phone": "+91 98765 43210"}
    body = ai_service.with_signature("Hi team,\nI would like to apply.\nBest regards,\nAda Lovelace\nada@example.com", profile, country)
    assert body.endswith("Best regards,\nAda Lovelace\nada@example.com\n+91 98765 43210\nLinkedIn: https://linkedin.com/in/ada")
    assert "GitHub" not in body
    assert body.count("Ada Lovelace") == 1


def test_country_and_per_country_resume_limits():
    client = register("limits@example.com")
    countries = [client.post("/api/countries", json={"label": name, "location_line": "", "phone": ""}) for name in ("A", "B", "C", "D")]
    assert [response.status_code for response in countries] == [200, 200, 200, 400]
    first, second = countries[0].json(), countries[1].json()
    for index in range(5):
        response = client.post("/api/resumes", data={"country_id": first["id"]}, files={"file": (f"a{index}.pdf", PDF, "application/pdf")})
        assert response.status_code == 200
    blocked = client.post("/api/resumes", data={"country_id": first["id"]}, files={"file": ("a6.pdf", PDF, "application/pdf")})
    assert blocked.status_code == 400
    other = client.post("/api/resumes", data={"country_id": second["id"]}, files={"file": ("b.pdf", PDF, "application/pdf")})
    assert other.status_code == 200


def test_single_jobs_stay_off_the_list_and_survive_uploads():
    client = register("single@example.com")
    country = client.post("/api/countries", json={"label": "India", "location_line": "", "phone": ""}).json()
    single = client.post(
        "/api/jobs",
        json={"company": "Solo", "role": "Dev", "contact_email": "s@solo.example", "country_id": country["id"], "source": "single"},
    ).json()
    assert client.get("/api/jobs").json() == []
    buffer = io.BytesIO()
    pd.DataFrame([{"Company": "Listed", "Email": "l@l.example"}]).to_excel(buffer, index=False)
    client.post(
        "/api/jobs/upload",
        files={"file": ("jobs.xlsx", buffer.getvalue(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        data={"country_id": country["id"]},
    )
    assert [job["company"] for job in client.get("/api/jobs").json()] == ["Listed"]
    assert client.put(f"/api/jobs/{single['id']}/resume", json={"resume_id": "missing"}).status_code == 400
    assert client.delete(f"/api/jobs/{single['id']}").status_code == 200


def test_each_role_gets_its_resume_and_a_skill_mention_does_not_win():
    client = register("roles@example.com")
    country = client.post("/api/countries", json={"label": "India", "location_line": "", "phone": ""}).json()
    names = [
        "AI-Full-Stack-Developer.pdf",
        "Backend-Developer.pdf",
        "Front-End-Developer.pdf",
        "Generative-AI-Engineer.pdf",
        "DevOps-Engineer.pdf",
    ]
    ids = {}
    for name in names:
        ids[name] = client.post("/api/resumes", data={"country_id": country["id"]}, files={"file": (name, PDF, "application/pdf")}).json()["id"]
    client.put(
        f"/api/resumes/{ids['Backend-Developer.pdf']}/details",
        json={"target_role": "Full Stack Developer", "skills": "Python, FastAPI"},
    )
    client.put(
        f"/api/resumes/{ids['DevOps-Engineer.pdf']}/details",
        json={"target_role": "DevOps Engineer", "skills": "Docker, Kubernetes, React"},
    )
    buffer = io.BytesIO()
    pd.DataFrame(
        [
            {"Company": "FE", "Role": "Frontend Developer", "Email": "fe@e.example"},
            {"Company": "RE", "Role": "React Developer", "Email": "re@e.example"},
            {"Company": "UI", "Role": "UI Developer", "Email": "ui@e.example"},
            {"Company": "BE", "Role": "Backend Developer", "Email": "be@e.example"},
            {"Company": "FS", "Role": "Full Stack Developer", "Email": "fs@e.example"},
            {"Company": "AI", "Role": "Generative AI Engineer", "Email": "ai@e.example"},
            {"Company": "DO", "Role": "DevOps Engineer", "Email": "do@e.example"},
            {"Company": "XX", "Role": "Accountant", "Email": "xx@e.example"},
        ]
    ).to_excel(buffer, index=False)
    uploaded = client.post(
        "/api/jobs/upload",
        files={"file": ("jobs.xlsx", buffer.getvalue(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        data={"country_id": country["id"]},
    )
    assert uploaded.status_code == 200, uploaded.text
    picked = {job["company"]: job["resume_id"] for job in client.get("/api/jobs").json()}
    assert picked["FE"] == ids["Front-End-Developer.pdf"]
    assert picked["RE"] == ids["Front-End-Developer.pdf"]
    assert picked["UI"] == ids["Front-End-Developer.pdf"]
    assert picked["BE"] == ids["Backend-Developer.pdf"]
    assert picked["FS"] == ids["AI-Full-Stack-Developer.pdf"]
    assert picked["AI"] == ids["Generative-AI-Engineer.pdf"]
    assert picked["DO"] == ids["DevOps-Engineer.pdf"]
    assert picked["XX"] == ids["AI-Full-Stack-Developer.pdf"]

    narrow = register("narrow@example.com")
    only = narrow.post("/api/countries", json={"label": "UAE", "location_line": "", "phone": ""}).json()
    backend = narrow.post("/api/resumes", data={"country_id": only["id"]}, files={"file": ("Backend-Developer.pdf", PDF, "application/pdf")}).json()
    devops = narrow.post("/api/resumes", data={"country_id": only["id"]}, files={"file": ("DevOps-Engineer.pdf", PDF, "application/pdf")}).json()
    narrow.put(f"/api/resumes/{devops['id']}/details", json={"target_role": "DevOps Engineer", "skills": "Docker, React"})
    created = narrow.post(
        "/api/jobs",
        json={"company": "React Co", "role": "React Developer", "contact_email": "r@react.example", "country_id": only["id"]},
    ).json()
    assert created["resume_id"] == backend["id"]
