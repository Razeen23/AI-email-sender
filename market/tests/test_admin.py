from __future__ import annotations

import io

import pandas as pd
import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook

from backend.db import connect
from backend.main import app
from backend.repositories import sends_repo
from backend.services import ai_service, auth_service, document_service, retention_service

PDF = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
PASSWORD = "password123"
ADMIN_EMAIL = "boss@example.com"
ADMIN_PASSWORD = "admin@123"


def register(email: str) -> TestClient:
    client = TestClient(app)
    response = client.post("/api/auth/register", json={"email": email, "password": PASSWORD})
    assert response.status_code == 200, response.text
    return client


@pytest.fixture
def admin(monkeypatch) -> TestClient:
    monkeypatch.setenv("ADMIN_EMAIL", ADMIN_EMAIL)
    monkeypatch.setenv("ADMIN_PASSWORD", ADMIN_PASSWORD)
    auth_service.ensure_admin()
    client = TestClient(app)
    response = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert response.status_code == 200, response.text
    assert response.json()["is_admin"] is True
    return client


def test_admin_account_is_created_and_promotes_an_existing_user(monkeypatch):
    register("existing-admin@example.com")
    monkeypatch.setenv("ADMIN_EMAIL", "existing-admin@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "new-admin-pass")
    auth_service.ensure_admin()
    auth_service.ensure_admin()
    client = TestClient(app)
    old = client.post("/api/auth/login", json={"email": "existing-admin@example.com", "password": PASSWORD})
    assert old.status_code == 401
    new = client.post("/api/auth/login", json={"email": "existing-admin@example.com", "password": "new-admin-pass"})
    assert new.status_code == 200
    assert new.json()["is_admin"] is True


def test_clients_cannot_use_admin_endpoints(admin):
    client = register("plain@example.com")
    assert client.get("/api/auth/me").json()["is_admin"] is False
    assert client.get("/api/admin/clients").status_code == 403
    me = client.get("/api/auth/me").json()
    assert client.post(f"/api/admin/clients/{me['id']}/impersonate").status_code == 403
    assert TestClient(app).get("/api/admin/clients").status_code == 401


def test_admin_sees_clients_and_their_details(admin):
    client = register("detail@example.com")
    client.put("/api/profile", json={"name": "Dee Tail", "email": "dee@example.com", "linkedin": "https://linkedin.com/in/dee"})
    client_id = client.get("/api/auth/me").json()["id"]

    listed = admin.get("/api/admin/clients").json()
    emails = [row["email"] for row in listed]
    assert "detail@example.com" in emails
    assert ADMIN_EMAIL not in emails

    detail = admin.get(f"/api/admin/clients/{client_id}")
    assert detail.status_code == 200, detail.text
    body = detail.json()
    assert body["profile"]["name"] == "Dee Tail"
    assert body["profile"]["linkedin"] == "https://linkedin.com/in/dee"
    assert body["setup"]["complete"] is False
    assert body["mailbox"]["configured"] is False

    admin_id = admin.get("/api/auth/me").json()["id"]
    assert admin.get(f"/api/admin/clients/{admin_id}").status_code == 404


def test_admin_can_sign_in_as_a_client_and_return(admin):
    client = register("victim@example.com")
    client.put("/api/profile", json={"name": "Vic Tim"})
    client_id = client.get("/api/auth/me").json()["id"]
    country = client.post("/api/countries", json={"label": "UAE", "location_line": "Dubai", "phone": ""}).json()
    job = client.post(
        "/api/jobs",
        json={"company": "Acme", "role": "Dev", "contact_email": "hr@acme.example", "country_id": country["id"]},
    ).json()

    started = admin.post(f"/api/admin/clients/{client_id}/impersonate")
    assert started.status_code == 200, started.text
    me = admin.get("/api/auth/me").json()
    assert me["id"] == client_id
    assert me["impersonated_by"] == ADMIN_EMAIL
    assert admin.get("/api/profile").json()["name"] == "Vic Tim"
    assert admin.get("/api/admin/clients").status_code == 403

    live = admin.post(
        "/api/sends",
        json={"dry_run": False, "items": [{"job_id": job["id"], "subject": "Hi", "body": "Hello", "country_id": country["id"]}]},
    )
    assert live.status_code == 403

    admin.put("/api/profile", json={"name": "Vic Tim Edited"})
    actions = [row["action"] for row in client_audit(client_id)]
    assert "Signed in as client" in actions
    assert "PUT /api/profile" in actions

    back = admin.post("/api/auth/stop-impersonating")
    assert back.status_code == 200, back.text
    assert back.json()["is_admin"] is True
    assert admin.get("/api/auth/me").json()["email"] == ADMIN_EMAIL
    assert admin.get("/api/admin/clients").status_code == 200
    assert "Returned to admin" in [row["action"] for row in client_audit(client_id)]


def client_audit(client_id: str) -> list[dict]:
    with connect() as conn:
        rows = conn.execute("SELECT action FROM admin_audit WHERE client_id = ?", (client_id,)).fetchall()
    return [dict(row) for row in rows]


def test_admin_cannot_impersonate_an_admin(admin):
    other = register("second-admin@example.com")
    other_id = other.get("/api/auth/me").json()["id"]
    with connect() as conn:
        conn.execute("UPDATE users SET is_admin = 1 WHERE id = ?", (other_id,))
    refused = admin.post(f"/api/admin/clients/{other_id}/impersonate")
    assert refused.status_code == 400
    assert admin.get("/api/auth/me").json()["email"] == ADMIN_EMAIL


def test_disabled_client_is_signed_out_and_cannot_sign_in(admin):
    client = register("disable-me@example.com")
    client_id = client.get("/api/auth/me").json()["id"]
    disabled = admin.post(f"/api/admin/clients/{client_id}/disabled", json={"disabled": True})
    assert disabled.status_code == 200
    assert disabled.json()["is_disabled"] is True
    assert client.get("/api/auth/me").status_code == 401
    login = TestClient(app).post("/api/auth/login", json={"email": "disable-me@example.com", "password": PASSWORD})
    assert login.status_code == 401
    admin.post(f"/api/admin/clients/{client_id}/disabled", json={"disabled": False})
    login = TestClient(app).post("/api/auth/login", json={"email": "disable-me@example.com", "password": PASSWORD})
    assert login.status_code == 200


def test_resume_limit_is_five():
    client = register("five@example.com")
    country = client.post("/api/countries", json={"label": "India", "location_line": "", "phone": ""}).json()
    for index in range(5):
        response = client.post(
            "/api/resumes",
            data={"country_id": country["id"]},
            files={"file": (f"r{index}.pdf", PDF, "application/pdf")},
        )
        assert response.status_code == 200, response.text
    sixth = client.post(
        "/api/resumes",
        data={"country_id": country["id"]},
        files={"file": ("r6.pdf", PDF, "application/pdf")},
    )
    assert sixth.status_code == 400
    assert "5" in sixth.json()["detail"]


def test_style_is_saved_and_used_in_the_prompt():
    client = register("style@example.com")
    assert client.get("/api/profile/style").json()["saved"] is False
    saved = client.put(
        "/api/profile/style",
        json={"email_style": "genz", "achievement_method": "star", "extra_instructions": "Mention I can join in 2 weeks."},
    )
    assert saved.status_code == 200
    assert saved.json() == {
        "email_style": "genz",
        "achievement_method": "star",
        "extra_instructions": "Mention I can join in 2 weeks.",
        "saved": True,
    }
    assert client.put("/api/profile/style", json={"email_style": "rude"}).status_code == 422
    client.put("/api/profile", json={"name": "Style Person"})
    assert client.get("/api/profile/style").json()["email_style"] == "genz"

    rules = ai_service._style_rules({"style": saved.json()})
    assert "Gen Z" in rules
    assert "STAR" in rules
    assert "join in 2 weeks" in rules
    assert "STAR" in ai_service._bullet_rules({"style": saved.json()})
    setup = client.get("/api/setup").json()
    steps = {step["key"]: step["done"] for step in setup["steps"]}
    assert steps["style"] is True
    assert steps["mailbox"] is False
    assert setup["percent"] == round(100 * 1 / 6)
    assert setup["complete"] is False


def test_import_moves_projects_out_of_experience(monkeypatch):
    client = register("roles@example.com")
    monkeypatch.setattr(document_service, "read_document", lambda _name, _content: "resume text")
    monkeypatch.setattr(
        ai_service,
        "extract_profile",
        lambda _text: {
            "name": "Role Person",
            "experience": [
                {"title": "GenAI Full Stack Developer", "company": "Hostzop", "dates": "2023 - Present", "location": "Dubai", "bullets": ["Storage"]},
                {"title": "AI Support Assistant", "company": "", "dates": "Present", "location": "", "bullets": ["600+ customers"]},
                {"title": "Billing", "company": "", "dates": "", "location": "", "bullets": ["Payment flow"]},
                {"title": "Intern", "company": "Aspire Systems", "dates": "2023", "location": "", "bullets": ["Face recognition"]},
            ],
            "projects": [{"name": "AI Email Sender", "tech": "Python", "bullets": ["50 emails per run"]}],
        },
    )
    draft = client.post("/api/profile/import", files={"file": ("cv.pdf", PDF, "application/pdf")})
    assert draft.status_code == 200, draft.text
    body = draft.json()
    assert [entry["company"] for entry in body["experience"]] == ["Hostzop", "Aspire Systems"]
    assert "projects" not in body["experience"][0]
    assert [project["name"] for project in body["projects"]] == ["AI Support Assistant", "Billing", "AI Email Sender"]
    assert body["projects"][1]["bullets"] == ["Payment flow"]


def test_uploads_are_kept_then_purged_but_send_history_stays():
    client = register("retention@example.com")
    client_id = client.get("/api/auth/me").json()["id"]

    template = client.get("/api/jobs/template")
    assert template.status_code == 200
    workbook = load_workbook(io.BytesIO(template.content))
    headers = [cell.value for cell in workbook["Jobs"][1]]
    assert headers == ["company name", "role", "email", "job description", "skills", "country", "referral name"]
    assert workbook["Jobs"].max_row == 1

    buffer = io.BytesIO()
    pd.DataFrame([{"company name": "Acme", "role": "Dev", "email": "hr@acme.example"}]).to_excel(buffer, index=False)
    uploaded = client.post(
        "/api/jobs/upload",
        files={"file": ("leads.xlsx", buffer.getvalue(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        data={"country_id": ""},
    )
    assert uploaded.status_code == 200, uploaded.text
    uploads = client.get("/api/jobs/uploads").json()
    assert len(uploads) == 1
    assert uploads[0]["filename"] == "leads.xlsx"
    assert uploads[0]["row_count"] == 1
    assert client.get(f"/api/jobs/uploads/{uploads[0]['id']}/file").status_code == 200

    sends_repo.record(
        client_id,
        job_id=uploaded.json()["jobs"][0]["id"],
        company="Acme",
        role="Dev",
        contact_email="hr@acme.example",
        country_label="",
        status="sent",
        subject="Hi",
        body="Hello",
        resume_filename="",
        error="",
    )
    assert retention_service.purge_expired_uploads() == 0
    with connect() as conn:
        conn.execute("UPDATE uploads SET expires_at = '2000-01-01T00:00:00+00:00' WHERE user_id = ?", (client_id,))
    assert retention_service.purge_expired_uploads() == 1

    assert client.get("/api/jobs/uploads").json() == []
    assert client.get("/api/jobs").json() == []
    assert client.get(f"/api/jobs/uploads/{uploads[0]['id']}/file").status_code == 404
    history = client.get("/api/sends").json()
    assert [(row["company"], row["role"], row["contact_email"]) for row in history] == [("Acme", "Dev", "hr@acme.example")]
