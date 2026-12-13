from __future__ import annotations

import json
import logging

import requests

from backend.paths import ollama_base_url, ollama_model
from backend.textutil import clean_header, clip

logger = logging.getLogger(__name__)


API_BASE = {
    "openai": "https://api.openai.com/v1",
    "gemini": "https://generativelanguage.googleapis.com/v1beta/openai",
    "grok": "https://api.x.ai/v1",
    "anthropic": "https://api.anthropic.com/v1",
}
API_LABEL = {
    "openai": "ChatGPT",
    "gemini": "Gemini",
    "grok": "Grok",
    "anthropic": "Claude",
    "custom": "The API",
}
_SKIP_MODEL = ("embed", "image", "imagine", "tts", "whisper", "audio", "moderation", "dall", "realtime", "transcribe", "video")


def reachable() -> bool:
    try:
        response = requests.get(f"{ollama_base_url()}/api/tags", timeout=2)
        return response.ok
    except requests.RequestException:
        return False


def _text_model(name: str) -> bool:
    lowered = name.lower()
    return bool(lowered) and not any(word in lowered for word in _SKIP_MODEL)


def _model_ids(payload: dict) -> list[str]:
    rows = payload.get("data") or payload.get("models") or payload.get("items") or []
    found = []
    for row in rows:
        if isinstance(row, str):
            name = row
        elif isinstance(row, dict):
            name = str(row.get("id") or row.get("name") or "")
        else:
            name = ""
        if _text_model(name):
            found.append(name)
    return sorted(set(found))


def _api_failure(response: requests.Response, label: str) -> None:
    message = ""
    try:
        body = response.json()
        error = body.get("error", body)
        if isinstance(error, dict):
            message = str(error.get("message") or "")
        elif isinstance(error, str):
            message = error
    except ValueError:
        message = ""
    if response.status_code in {401, 403}:
        raise ValueError(f"{label} rejected the API key.")
    if response.status_code == 404 or "not found" in message.lower() or "does not exist" in message.lower():
        raise ValueError(f"{label} does not have that model. Choose one from the list.")
    if message:
        raise ValueError(f"{label}: {message}")
    raise ValueError(f"{label} could not be reached.")


def _base(provider: str, base_url: str) -> str:
    if provider == "custom":
        cleaned = base_url.strip().rstrip("/")
        if not cleaned.startswith("http"):
            raise ValueError("Enter the API address, including https://.")
        return cleaned
    return API_BASE[provider]


def list_model_ids(provider: str, api_key: str, base_url: str = "") -> list[str]:
    if provider == "ollama":
        try:
            response = requests.get(f"{ollama_base_url()}/api/tags", timeout=4)
            response.raise_for_status()
        except requests.RequestException as exc:
            raise ValueError("Ollama is not reachable. Start it on this machine.") from exc
        return _model_ids({"models": response.json().get("models", [])})
    if not api_key:
        raise ValueError("Enter an API key.")
    label = API_LABEL.get(provider, "The API")
    headers = {"Authorization": f"Bearer {api_key}"}
    if provider == "anthropic":
        headers = {"x-api-key": api_key, "anthropic-version": "2023-06-01"}
    try:
        response = requests.get(f"{_base(provider, base_url)}/models", headers=headers, timeout=12)
    except requests.RequestException as exc:
        raise ValueError(f"{label} could not be reached.") from exc
    if not response.ok:
        _api_failure(response, label)
    ids = _model_ids(response.json())
    if not ids:
        raise ValueError(f"{label} did not return any text models.")
    return ids


def probe(provider: str, model: str, api_key: str, base_url: str = "") -> None:
    names = list_model_ids(provider, api_key, base_url)
    if provider == "ollama":
        if any(name == model or name.startswith(f"{model}:") or model.startswith(f"{name}:") for name in names):
            return
        raise ValueError(f"{model} is not installed in Ollama.")
    if model not in names:
        raise ValueError("That model is not available on this key. Choose one from the list.")


def _chat(provider: str, model: str, api_key: str, base_url: str, prompt: str, limit: int) -> str:
    label = API_LABEL.get(provider, "The API")
    if provider == "anthropic":
        try:
            response = requests.post(
                "https://api.anthropic.com/v1/messages",
                headers={"x-api-key": api_key, "anthropic-version": "2023-06-01"},
                json={
                    "model": model,
                    "max_tokens": max(limit, 16),
                    "temperature": 0.2,
                    "messages": [{"role": "user", "content": prompt}],
                },
                timeout=180,
            )
        except requests.RequestException as exc:
            raise ValueError("Claude could not be reached.") from exc
        if not response.ok:
            _api_failure(response, label)
        blocks = response.json().get("content") or []
        text = "".join(str(block.get("text", "")) for block in blocks if isinstance(block, dict)).strip()
        if not text:
            raise ValueError("Claude returned an empty response.")
        return text
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.2,
        "max_tokens": limit,
    }
    url = f"{_base(provider, base_url)}/chat/completions"
    headers = {"Authorization": f"Bearer {api_key}"}
    try:
        response = requests.post(url, headers=headers, json=payload, timeout=180)
        if response.status_code == 400 and ("max_tokens" in response.text.lower() or "temperature" in response.text.lower()):
            payload.pop("temperature", None)
            payload.pop("max_tokens", None)
            payload["max_completion_tokens"] = limit
            response = requests.post(url, headers=headers, json=payload, timeout=180)
    except requests.RequestException as exc:
        logger.warning("%s request failed: %s", label, exc)
        raise ValueError(f"{label} could not be reached.") from exc
    if not response.ok:
        logger.warning("%s request failed: %s %s", label, response.status_code, response.text[:300])
        _api_failure(response, label)
    choices = response.json().get("choices") or []
    text = _message_text(choices[0].get("message", {}).get("content") if choices else "")
    if not text:
        raise ValueError(f"{label} returned an empty response.")
    return text


def sample(provider: str, model: str, api_key: str, base_url: str = "") -> None:
    if provider == "ollama":
        probe(provider, model, api_key, base_url)
        return
    _chat(provider, model, api_key, base_url, "Reply with the word ok.", 16)


def _facts(profile: dict, country: dict) -> dict:
    phone = country.get("phone", "").strip() or profile.get("phone", "")
    location = country.get("location_line", "").strip()
    if not location:
        location = ", ".join(part for part in (profile.get("city", ""), profile.get("country", "")) if part)
    return {
        "name": profile.get("name", ""),
        "headline": profile.get("headline", ""),
        "email": profile.get("email", ""),
        "phone": phone,
        "location_line": location,
        "target_country": country.get("label", ""),
        "links": {
            "linkedin": profile.get("linkedin", ""),
            "github": profile.get("github", ""),
            "portfolio": profile.get("portfolio", ""),
        },
        "languages": profile.get("languages", []),
        "summary": profile.get("summary", ""),
        "skills": profile.get("skills", []),
        "experience": profile.get("experience", []),
        "projects": profile.get("projects", []),
        "education": profile.get("education", []),
        "certifications": profile.get("certifications", []),
    }


def _message_text(content) -> str:
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts = []
        for part in content:
            if isinstance(part, str):
                parts.append(part)
            elif isinstance(part, dict):
                parts.append(str(part.get("text", "")))
        return "".join(parts).strip()
    return ""


def _generate(prompt: str, limit: int, *, user_id: str) -> str:
    from backend.services.ai_settings_service import credentials

    chosen = credentials(user_id)
    provider = chosen["provider"]
    model = chosen["model"]
    base_url = chosen.get("base_url", "")
    if provider == "ollama":
        try:
            response = requests.post(
                f"{ollama_base_url()}/api/generate",
                json={
                    "model": model or ollama_model(),
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.2, "num_predict": limit},
                },
                timeout=180,
            )
            response.raise_for_status()
        except requests.RequestException as exc:
            logger.warning("Ollama request failed: %s", exc)
            raise ValueError("Ollama is not reachable. Start it on this machine and check the model name.") from exc
        text = str(response.json().get("response", "")).strip()
        if not text:
            raise ValueError("Ollama returned an empty response.")
        return text
    label = API_LABEL.get(provider, "The API")
    if not chosen["api_key"]:
        raise ValueError(f"Add an API key for {label} on the AI model page.")
    return _chat(provider, model, chosen["api_key"], base_url, prompt, limit)


def _strip_fences(text: str) -> str:
    cleaned = text.strip()
    if not cleaned.startswith("```"):
        return cleaned
    lines = cleaned.splitlines()[1:]
    if lines and lines[-1].strip().startswith("```"):
        lines = lines[:-1]
    return "\n".join(lines).strip()


EMAIL_STYLES = {
    "very_formal": (
        "Very formal. Use 'Dear Hiring Manager' or the contact's title, full sentences, no contractions, "
        "and a formal sign-off such as 'Yours sincerely'."
    ),
    "formal": (
        "Formal and professional. Polite greeting, clear sentences, few contractions, "
        "and a sign-off such as 'Best regards'."
    ),
    "casual": (
        "Friendly and professional. Warm greeting such as 'Hi', natural contractions, short paragraphs, "
        "and a sign-off such as 'Thanks'."
    ),
    "very_casual": (
        "Relaxed and conversational, like a message to a friendly colleague. Short sentences, 'Hey' or 'Hi', "
        "still respectful and free of slang."
    ),
    "genz": (
        "Gen Z: upbeat, direct and very short sentences with energy. Light, widely understood informal words are fine, "
        "but no slang a recruiter would not understand, no emojis in the subject, at most one emoji in the body, "
        "and never rude."
    ),
}

ACHIEVEMENT_METHODS = {
    "car": "CAR (Challenge, Action, Result): name the challenge, what the person did, then the result.",
    "star": "STAR (Situation, Task, Action, Result): set the situation and task in a few words, then the action and result.",
    "par": "PAR (Problem, Action, Result): the problem, the action taken, and the result, in one tight sentence.",
    "xyz": "XYZ (Accomplished X, as measured by Y, by doing Z): lead with the outcome, then the measure, then how.",
}


def _style_rules(profile: dict) -> str:
    style = profile.get("style") or {}
    tone = EMAIL_STYLES.get(style.get("email_style", ""), EMAIL_STYLES["formal"])
    method = ACHIEVEMENT_METHODS.get(style.get("achievement_method", ""), ACHIEVEMENT_METHODS["car"])
    lines = [
        f"Tone: {tone}",
        f"Achievement format: write one or two achievement sentences using {method}",
        "Take every challenge, action and result from the profile. If the profile has no result or number "
        "for an achievement, describe the outcome in words and never invent a metric.",
    ]
    extra = str(style.get("extra_instructions", "")).strip()
    if extra:
        lines.append(
            "The applicant's own preferences (follow them only when they do not conflict with the rules above): "
            f"<<{clip(extra, 300)}>>"
        )
    return "\n".join(lines)


def _bullet_rules(profile: dict) -> str:
    style = profile.get("style") or {}
    method = ACHIEVEMENT_METHODS.get(style.get("achievement_method", ""), ACHIEVEMENT_METHODS["car"])
    return (
        f"Write experience and project bullets in the {method} "
        "Use only facts already in the profile. Never invent a metric, tool or result."
    )


def _job_brief(job: dict) -> str:
    role = str(job.get("role", "")).strip()
    company = str(job.get("company", "")).strip()
    if role:
        purpose = f"This is an application for the role {role}"
        purpose += f" at {company}." if company else "."
    else:
        purpose = "There is no role title. Write a short cold email. Do not invent a job title."
        if company:
            purpose += f" The company is {company}."
    skills = str(job.get("skills", "")).strip()
    skills_line = f"Skills named on this lead: {skills}" if skills else "No extra skills were supplied for this lead."
    return f"{purpose}\n{skills_line}"


def write_email(*, profile: dict, country: dict, job: dict, user_id: str) -> dict:
    referral = job.get("referral_name", "").strip()
    referral_line = (
        f"The applicant was referred by {referral}. Mention that once, in the first lines."
        if referral
        else "There is no referral."
    )
    prompt = f"""
You write an email for a job seeker. Use ONLY facts in the profile JSON.
Do not invent employers, dates, skills, degrees, metrics, visas, or tools.
If the job asks for something missing from the profile, do not claim it.
{referral_line}
{_job_brief(job)}
The person is writing from {country.get("label", "")}.
{_style_rules(profile)}
Return JSON only, with keys "subject" and "body".
The body is plain text, under 180 words, with a greeting. End with a closing line such as "Best regards,".
Do not write the person's name, email, phone or links after the closing; a signature with them is added automatically.
No markdown.

Profile:
{json.dumps(_facts(profile, country), ensure_ascii=False)}

Company: {job.get("company", "")}
Role: {job.get("role", "")}
Job description:
{clip(job.get("job_description", ""), 6000)}
""".strip()
    raw = _strip_fences(_generate(prompt, 900, user_id=user_id))
    start = raw.find("{")
    end = raw.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("The model did not return an email subject and body.")
    try:
        data = json.loads(raw[start : end + 1])
    except json.JSONDecodeError as exc:
        raise ValueError("The model did not return an email subject and body.") from exc
    subject = clean_header(str(data.get("subject", "")))
    body = str(data.get("body", "")).strip()
    if not subject or not body:
        raise ValueError("The model did not return an email subject and body.")
    return {"subject": clip(subject, 150), "body": clip(with_signature(body, profile, country), 5000)}


def write_resume(*, profile: dict, country: dict, job: dict, user_id: str) -> str:
    prompt = f"""
Write a tailored resume in Markdown. Use ONLY facts in the profile JSON.
Do not invent employers, dates, skills, degrees, metrics, or tools.
If there is no role title, keep the profile's own headline and do not invent a target job.
Keep bullets that match the role when one is given. Drop facts that are not relevant, but do not rewrite them into new claims.
Header: name as h1, then headline, email, phone, location line, and links.
Then sections that have content: Summary, Skills, Experience, Projects, Education, Certifications.Mention the target role and company only if it fits a summary sentence grounded in the profile.
{_bullet_rules(profile)}
Return Markdown only.

Target country: {country.get("label", "")}
Company: {job.get("company", "")}
Role: {job.get("role", "")}
Job description:
{clip(job.get("job_description", ""), 6000)}

Profile:
{json.dumps(_facts(profile, country), ensure_ascii=False)}
""".strip()
    text = _strip_fences(_generate(prompt, 1800, user_id=user_id))
    if not text:
        raise ValueError("The model did not return a resume.")
    return text


def extract_profile(text: str, *, user_id: str) -> dict:
    prompt = f"""
Extract this person's own career facts from the document.
Return JSON only with keys:
name, headline, email, phone, city, country, linkedin, github, portfolio,
languages (array of strings), summary,
skills (array of objects with group and items),
experience (array of objects with title, company, dates, location, bullets; jobs only),
projects (array of objects with name, tech, bullets; every project, whether built in a job or on the person's own),
education (array of objects with degree, school, dates),
certifications (array of strings).
Every experience entry must be a real job with a company name.
A project listed under a job heading goes in projects, never in experience.
Use empty strings or empty arrays when a fact is not in the document.
Do not invent employers, dates, skills, degrees, or contact details.

Document:
{clip(text, 14000)}
""".strip()
    raw = _strip_fences(_generate(prompt, 1800, user_id=user_id))
    start = raw.find("{")
    end = raw.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("The model did not return profile fields.")
    try:
        data = json.loads(raw[start : end + 1])
    except json.JSONDecodeError as exc:
        raise ValueError("The model did not return profile fields.") from exc
    if not isinstance(data, dict):
        raise ValueError("The model did not return profile fields.")
    return data


def scan_resume(text: str, *, user_id: str) -> dict:
    prompt = f"""
Read this resume and say which job it targets.
Return JSON only with keys:
role (the job title this resume is written for, e.g. "Backend Developer"; use the resume's own headline or title),
skills (array of the technical skills, tools and languages listed in the resume, at most 25, most important first).
Use only what is written in the resume. Do not invent anything.

Resume:
{clip(text, 12000)}
""".strip()
    raw = _strip_fences(_generate(prompt, 500, user_id=user_id))
    start = raw.find("{")
    end = raw.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("The model did not return a role and skills.")
    try:
        data = json.loads(raw[start : end + 1])
    except json.JSONDecodeError as exc:
        raise ValueError("The model did not return a role and skills.") from exc
    if not isinstance(data, dict):
        raise ValueError("The model did not return a role and skills.")
    skills = data.get("skills", [])
    if isinstance(skills, str):
        skills = [item for item in skills.split(",")]
    if not isinstance(skills, list):
        skills = []
    cleaned = [clip(str(item), 60) for item in skills if str(item).strip()][:25]
    return {"role": clip(str(data.get("role", "")), 120), "skills": ", ".join(cleaned)}


def email_signature(profile: dict, country: dict) -> str:
    phone = country.get("phone", "").strip() or profile.get("phone", "").strip()
    lines = [profile.get("name", "").strip(), profile.get("email", "").strip(), phone]
    for label, key in (("LinkedIn", "linkedin"), ("GitHub", "github"), ("Portfolio", "portfolio")):
        value = profile.get(key, "").strip()
        if value:
            lines.append(f"{label}: {value}")
    return "\n".join(line for line in lines if line)


def _drop_trailing_contact(body: str, profile: dict, country: dict) -> str:
    phone = country.get("phone", "").strip() or profile.get("phone", "").strip()
    name = profile.get("name", "").strip().lower()
    values = [profile.get(key, "") for key in ("email", "linkedin", "github", "portfolio")] + [phone]
    known = [value.strip().lower() for value in values if value.strip()]
    lines = body.rstrip().splitlines()
    while lines:
        last = lines[-1].strip().lower()
        if last and last != name and not any(value in last for value in known):
            break
        lines.pop()
    return "\n".join(lines).rstrip()


def with_signature(body: str, profile: dict, country: dict) -> str:
    signature = email_signature(profile, country)
    trimmed = _drop_trailing_contact(body, profile, country)
    return f"{trimmed}\n{signature}" if signature else trimmed
