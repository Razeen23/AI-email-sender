from __future__ import annotations

from backend.models.schemas import AiIn, AiModelsIn
from backend.paths import ollama_model
from backend.repositories import ai_repo
from backend.security import decrypt_secret, encrypt_secret
from backend.services import ai_service
from backend.textutil import clip

PROVIDERS = ("ollama", "openai", "anthropic", "gemini", "grok", "custom")


def _public(provider: str, model: str, base_url: str, key_set: bool, reachable: bool) -> dict:
    return {"provider": provider, "model": model, "base_url": base_url, "key_set": key_set, "reachable": reachable}


def current(user_id: str) -> dict:
    saved = ai_repo.get(user_id)
    if not saved:
        model = ollama_model()
        return _public("ollama", model, "", False, _reachable("ollama", model, "", ""))
    key = decrypt_secret(saved["api_key_encrypted"]) if saved["api_key_encrypted"] else ""
    base_url = saved.get("base_url") or ""
    return _public(
        saved["provider"],
        saved["model"],
        base_url,
        bool(key),
        _reachable(saved["provider"], saved["model"], key, base_url),
    )


def credentials(user_id: str) -> dict:
    saved = ai_repo.get(user_id)
    if not saved:
        return {"provider": "ollama", "model": ollama_model(), "api_key": "", "base_url": ""}
    key = decrypt_secret(saved["api_key_encrypted"]) if saved["api_key_encrypted"] else ""
    return {
        "provider": saved["provider"],
        "model": saved["model"],
        "api_key": key,
        "base_url": saved.get("base_url") or "",
    }


def _reachable(provider: str, model: str, api_key: str, base_url: str) -> bool:
    try:
        ai_service.probe(provider, model, api_key, base_url)
    except ValueError:
        return False
    return True


def _resolved_key(user_id: str, provider: str, typed: str) -> str:
    if provider == "ollama":
        return ""
    cleaned = typed.strip()
    if cleaned:
        return cleaned
    saved = ai_repo.get(user_id)
    if saved and saved["provider"] == provider and saved["api_key_encrypted"]:
        return decrypt_secret(saved["api_key_encrypted"])
    raise ValueError("Enter an API key.")


def _base_url(provider: str, typed: str) -> str:
    if provider != "custom":
        return ""
    cleaned = clip(typed.strip(), 300).rstrip("/")
    if not cleaned.startswith("http"):
        raise ValueError("Enter the API address, including https://.")
    return cleaned


def _clean(user_id: str, body: AiIn) -> dict:
    if body.provider not in PROVIDERS:
        raise ValueError("Choose a local model or an API.")
    model = clip(body.model, 120)
    if not model:
        raise ValueError("Choose a model.")
    return {
        "provider": body.provider,
        "model": model,
        "api_key": _resolved_key(user_id, body.provider, body.api_key),
        "base_url": _base_url(body.provider, body.base_url),
    }


def list_models(user_id: str, body: AiModelsIn) -> dict:
    if body.provider not in PROVIDERS:
        raise ValueError("Choose a local model or an API.")
    key = "" if body.provider == "ollama" else _resolved_key(user_id, body.provider, body.api_key)
    base_url = _base_url(body.provider, body.base_url)
    return {"models": ai_service.list_model_ids(body.provider, key, base_url)}


def save(user_id: str, body: AiIn) -> dict:
    cleaned = _clean(user_id, body)
    ai_service.probe(cleaned["provider"], cleaned["model"], cleaned["api_key"], cleaned["base_url"])
    ai_repo.upsert(
        user_id,
        provider=cleaned["provider"],
        model=cleaned["model"],
        api_key_encrypted=encrypt_secret(cleaned["api_key"]) if cleaned["api_key"] else "",
        base_url=cleaned["base_url"],
    )
    return current(user_id)


def test_connection(user_id: str, body: AiIn) -> dict:
    cleaned = _clean(user_id, body)
    ai_service.sample(cleaned["provider"], cleaned["model"], cleaned["api_key"], cleaned["base_url"])
    return save(
        user_id,
        AiIn(provider=cleaned["provider"], model=cleaned["model"], api_key=cleaned["api_key"], base_url=cleaned["base_url"]),
    )
