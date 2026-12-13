from __future__ import annotations

from backend.repositories import countries_repo, mailbox_repo, profiles_repo, resumes_repo


def status(user_id: str) -> dict:
    profile = profiles_repo.get(user_id)
    style = profiles_repo.get_style(user_id)
    steps = [
        {
            "key": "profile",
            "label": "Personal details: name, contact email and phone",
            "done": bool(profile["name"].strip() and profile["email"].strip() and profile["phone"].strip()),
            "link": "/profile",
        },
        {
            "key": "links",
            "label": "Links: LinkedIn, GitHub or portfolio website",
            "done": bool(profile["linkedin"].strip() or profile["github"].strip() or profile["portfolio"].strip()),
            "optional": True,
            "link": "/profile",
        },
        {
            "key": "experience",
            "label": "Experience, projects and skills",
            "done": bool(profile["experience"] or profile["projects"]) and bool(profile["skills"]),
            "link": "/profile",
        },
        {
            "key": "countries",
            "label": "Countries you are applying in",
            "done": bool(countries_repo.list_for_user(user_id)),
            "link": "/countries",
        },
        {
            "key": "resumes",
            "label": "Resumes (up to 5 per country)",
            "done": bool(resumes_repo.list_for_user(user_id)),
            "link": "/resumes",
        },
        {
            "key": "style",
            "label": "Email style and achievement method",
            "done": style["saved"],
            "link": "/style",
        },
        {
            "key": "mailbox",
            "label": "Connect your own email (SMTP)",
            "done": mailbox_repo.get(user_id) is not None,
            "link": "/mailbox",
        },
    ]
    for step in steps:
        step.setdefault("optional", False)
    required = [step for step in steps if not step["optional"]]
    done = sum(1 for step in required if step["done"])
    return {
        "complete": done == len(required),
        "percent": round(100 * done / len(required)),
        "steps": steps,
    }
