"""Local final Git and credential checks; prints filenames, never key values."""

import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASELINE = "708e57bb5fdec543c52eb6d0b669f3c82bb05651"
BRANCH = "feature/ai-ml-development"
MIGRATION = "supabase/migrations/20261229130000_ai_portfolio_knowledge.sql"

SECRET_PATTERNS = [
    re.compile(rb"AIza[A-Za-z0-9_-]{30,}"),
    re.compile(rb"sb_(?:secret|publishable)_[A-Za-z0-9_-]{20,}"),
    re.compile(rb"eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}"),
    re.compile(rb"re_[A-Za-z0-9_-]{25,}"),
    re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(rb"postgres(?:ql)?://[^\s:/]+:[^\s@]+@"),
]


def git(*args: str) -> str:
    result = subprocess.run(
        ["git", *args], cwd=ROOT, check=True, capture_output=True, text=True
    )
    return result.stdout


def main() -> None:
    if git("branch", "--show-current").strip() != BRANCH:
        raise ValueError("Incorrect feature branch")
    if git("rev-parse", "HEAD").strip() != BASELINE:
        raise ValueError("Unexpected HEAD; do not commit in AI implementation phase")
    if git("rev-parse", "main").strip() != "3f26c80b718943a85b46091bfb9f67634388c279":
        raise ValueError("Unexpected main branch baseline")
    if git("diff", "--cached", "--name-only").strip():
        raise ValueError("Unexpected staged changes")
    files = sorted(
        set(
            git("diff", "--name-only", "-z").split("\0")
            + git("ls-files", "--others", "--exclude-standard", "-z").split("\0")
        )
        - {""}
    )
    for file in files:
        if not (file.startswith("ai-service/") or file == MIGRATION):
            raise ValueError(f"Unexpected changed file: {file}")
        path = ROOT / file
        if path.name.startswith(".env") and path.name != ".env.example":
            raise ValueError(f"Private environment file detected: {file}")
        data = path.read_bytes()
        if any(pattern.search(data) for pattern in SECRET_PATTERNS):
            raise ValueError(f"Possible credential in {file}; inspect locally")
        if data.startswith(b"\xef\xbb\xbf"):
            raise ValueError(f"Unexpected UTF-8 BOM: {file}")
        if any(line.rstrip(b" \t") != line for line in data.splitlines()):
            raise ValueError(f"Trailing whitespace: {file}")
    for file in (
        "ai-service/.env",
        "ai-service/.venv/Scripts/python.exe",
        "ai-service/.phase6-work/public-candidates.json",
        "ai-service/.phase6-work/usage.sqlite3",
    ):
        git("check-ignore", "-q", "--", file)
    git("diff", "--check")
    print("Branch and baseline: PASS")
    print("No staged changes; frontend and backend source unchanged: PASS")
    print(f"Credential pattern and whitespace scan: PASS ({len(files)} files)")
    print("Private local files ignored: PASS")
    for file in files:
        print(file)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        if isinstance(error, ValueError):
            print(str(error))
        else:
            print(f"Acceptance check failed: {type(error).__name__}")
        raise SystemExit(1) from None
