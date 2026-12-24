"""Refuse private files or development artifacts without echoing their contents."""
from pathlib import Path
import re
import subprocess

PRIVATE = re.compile(
    r"(?i)(^|/)(?:prompts?|\.claude|\.codex|local-handoffs|private-docs|\.cursor)(?:/|$)"
    r"|(?:^|/)(?:agents|antigravity|claude)\.md$|[^/]*prompt[^/]*\.(?:md|txt)$|\.prompt$"
)
SECRET = re.compile(
    rb"-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|\b(?:sk-(?:proj-)?|gh[pousr]_|github_pat_|AIza)[\w-]{24,}"
    rb"|(?:AKIA|ASIA)[A-Z0-9]{16}|(?i:(?:api[_-]?key|client_secret|access_token|accountkey)"
    rb"""['"]?\s*[:=]\s*['"][^'"\s]{12,}['"])"""
)
DEBUG = re.compile(rb"sourceMappingURL\s*=|console\s*\.\s*(?:debug|log|info|trace|warn|error)\s*\(|/\*!|<!--")
RESERVED = re.compile(rb"""['"]/(?:api/)?(?:admin|internal|unreleased|swagger|openapi)(?:[./'"]|$)""")
TEXT = {".js", ".mjs", ".jsx", ".css", ".json", ".html", ".svg", ".ts", ".tsx", ".txt", ".webmanifest"}


def issues(path, built):
    if path.name.startswith(".env") or path.suffix in {".map", ".pem", ".key"} or PRIVATE.search(path.as_posix()):
        yield "private artifact"
    if path.suffix.lower() not in TEXT:
        return
    data = path.read_bytes()
    if SECRET.search(data):
        yield "possible embedded credential"
    if built and path.suffix in {".js", ".css", ".html", ".mjs"}:
        if DEBUG.search(data):
            yield "development output"
        if RESERVED.search(data):
            yield "reserved route"


def main():
    tracked = subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")
    errors = [f"Local-only file tracked: {f}" for f in tracked if PRIVATE.search(f)]
    for folder in ("src", "public", "dist"):
        for path in (Path("frontend") / folder).rglob("*"):
            if path.is_file():
                errors.extend(f"{reason}: {path}" for reason in issues(path, folder == "dist"))
    for name in ("terms.html", "index.html", "third-party-licenses.txt"):
        if not (Path("frontend/dist") / name).is_file():
            errors.append(f"Missing {name}")
    if errors:
        raise SystemExit("\n".join(errors))
    print("Checked local-only filenames, browser source and production assets.")


if __name__ == "__main__":
    main()
