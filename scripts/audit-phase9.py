"""Local read-only candidate scan. Never print credential values or source text."""
import argparse
import pathlib
import re
import subprocess
import sys
import json

PATTERN = (
    r"AIza[A-Za-z0-9_-]{35}|re_[A-Za-z0-9_-]{25,}|(AKIA|ASIA)[A-Z0-9]{16}|"
    r"-----BEGIN ([A-Z ]+ )?PRIVATE KEY-----|sb_secret_[A-Za-z0-9_-]+|"
    r"gh[pousr]_[A-Za-z0-9_]{30,}|github_pat_[A-Za-z0-9_]+|"
    r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|"
    r"xox[baprs]-[A-Za-z0-9-]{12,}|postgres(ql)?://[^[:space:]/]+:[^[:space:]@]+@"
)
PUBLIC_MARKERS = re.compile(
    r"\b(?:confidential|internal[- ]only|intranet|employee[- ]only|clarivate|DNE|StateHub|iHub)\b",
    re.I,
)
SECRET_PATH = re.compile(
    r"(^|/)(?:\.env(?:\.(?!example$|template$)[^/]+)?|\.npmrc|\.pypirc|\.netrc)$|"
    r"\.(?:pem|key|pfx|p12|sqlite3?|db|dump)$", re.I,
)


def git(*args):
    p = subprocess.run(["git", *args], capture_output=True)
    if p.returncode != 0:
        raise RuntimeError(f"Git read operation failed ({p.returncode})")
    return p.stdout


def grep(revision=None):
    command = ["git", "grep", "-l", "-I", "-E", "-e", PATTERN]
    if revision:
        command.append(revision)
    command.append("--")
    p = subprocess.run(command, capture_output=True)
    if p.returncode not in (0, 1):
        raise RuntimeError("Credential pattern scan failed")
    return p.stdout.decode("utf-8", errors="replace").splitlines()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--report", required=True, type=pathlib.Path)
    parser.add_argument("--history", action="store_true")
    args = parser.parse_args()
    root = pathlib.Path(git("rev-parse", "--show-toplevel").decode().strip()).resolve()
    import os
    os.chdir(root)
    tracked = git("ls-files", "-z").decode("utf-8", errors="replace").split("\0")
    untracked = git("ls-files", "--others", "--exclude-standard", "-z").decode("utf-8", errors="replace").split("\0")
    candidates = set(grep())
    # ERE character class translation solely for Python's regex engine.
    pattern = re.compile(PATTERN.replace("[:space:]", r"\s"))
    suspicious_paths, content_markers, media = [], [], []
    for item in filter(None, tracked + untracked):
        p = pathlib.Path(item)
        if SECRET_PATH.search(item):
            suspicious_paths.append(item)
        if not p.is_file() or p.is_symlink():
            continue
        if item.startswith("frontend/public/"):
            media.append(item)
        # Check text working tree (including new, untracked deployment files).
        if p.stat().st_size <= 5 * 1024 * 1024:
            data = p.read_bytes()
            if b"\0" in data[:8192]:
                continue
            text = data.decode("utf-8", errors="replace")
            if pattern.search(text):
                candidates.add(item)
            if (item.startswith(("frontend/src/", "frontend/public/")) or
                item == "backend/src/modules/portfolio/portfolio.data.ts") and PUBLIC_MARKERS.search(text):
                content_markers.append(item)
    history = set()
    if args.history:
        for revision in git("rev-list", "--all").decode().splitlines():
            history.update(grep(revision))
    report = {
        "tracked_files": len([p for p in tracked if p]),
        "credential_candidate_paths": sorted(candidates),
        "sensitive_filename_candidates": sorted(set(suspicious_paths)),
        "public_content_review_candidates": sorted(set(content_markers)),
        "public_asset_paths_for_manual_review": sorted(set(media)),
        "history_candidate_paths": sorted(history),
        "history_scanned": args.history,
        "status": "REVIEW_REQUIRED",
        "limitations": "Pattern scan is not comprehensive secret discovery; review media metadata, known synthetic fixtures, provider logs and actual database content separately.",
    }
    args.report.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Tracked files: {report['tracked_files']}")
    print(f"Credential candidates: {len(candidates)}")
    print(f"Sensitive filenames: {len(suspicious_paths)}")
    print(f"Public content review candidates: {len(content_markers)}")
    print(f"Public asset review paths: {len(media)}")
    print(f"History candidates: {len(history)}")
    print("REVIEW_REQUIRED — report saved locally; do not share unreviewed content.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
