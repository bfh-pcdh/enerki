"""Einstiegspunkt für GitHub Actions: Review des aktuellen Pull Requests."""
import json
import os
import re

import reviewer

API = os.environ.get("GITHUB_API_URL", "https://api.github.com")
REPO = os.environ["GITHUB_REPOSITORY"]


def github(path, payload=None):
    headers = {"Authorization": f"Bearer {os.environ['GH_TOKEN']}", "Accept": "application/vnd.github+json"}
    return reviewer.request_json(f"{API}/repos/{REPO}{path}", headers, payload)


def fetch_diff(number):
    parts, skipped, size, page = [], [], 0, 1
    while True:
        files = github(f"/pulls/{number}/files?per_page=100&page={page}")
        for f in files:
            block = f"### {f['filename']}\n{f.get('patch', '')}\n"
            if not f.get("patch") or size + len(block) > reviewer.MAX_DIFF_CHARS:
                skipped.append(f["filename"])
                continue
            parts.append(block)
            size += len(block)
        if len(files) < 100:
            return "".join(parts), skipped
        page += 1


def main():
    with open(os.environ["GITHUB_EVENT_PATH"], encoding="utf-8") as fh:
        pr = json.load(fh)["pull_request"]
    diff, skipped = fetch_diff(pr["number"])
    if not diff:
        print("Kein prüfbarer Diff")
        return
    text = reviewer.ask_llm(pr["title"], pr.get("body") or "", diff)
    text = re.sub(r"@(?=\w)", "@​", text)  # keine Benachrichtigungen durch das Modell
    body = f"## 🤖 Automatisches Review ({reviewer.LLM_MODEL})\n\n{text}"
    if skipped:
        body += "\n\n_Nicht geprüft (zu gross oder ohne Diff): " + ", ".join(f"`{p}`" for p in skipped) + "_"
    body += "\n\n_KI-generiert, bitte kritisch prüfen._"
    github(f"/issues/{pr['number']}/comments", {"body": body})
    print("Review gepostet")


if __name__ == "__main__":
    main()
