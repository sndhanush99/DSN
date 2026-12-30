"""Bounded live evaluation against the approved actual portfolio corpus."""

import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import create_app
from app.rag.budget import Budget
from app.rag.knowledge import approved_chunks, snapshot_id
from app.rag.providers import GeminiEmbeddings, PortfolioDB, query_input
from app.rag.service import MIN_SIMILARITY

WORK = Path(__file__).resolve().parents[1] / ".phase6-work"


def main() -> None:
    chunks = approved_chunks(
        json.loads((WORK / "public-candidates.json").read_text(encoding="utf-8-sig"))
    )
    expected = json.loads((WORK / "expected-snapshot.json").read_text())
    if expected["snapshot_id"] != snapshot_id(chunks):
        raise ValueError("Manifest changed since SQL export")
    settings = get_settings()
    db = PortfolioDB(settings)
    embedder = GeminiEmbeddings(settings, Budget(WORK / "usage.sqlite3"))
    cases = {}
    for chunk in chunks:
        if chunk.section not in cases:
            cases[chunk.section] = chunk
    if not cases:
        raise ValueError("Empty approved corpus")
    missing = {
        "profile",
        "projects",
        "skills",
        "experience",
        "education",
        "certifications",
    } - cases.keys()
    if missing:
        print("No approved source for sections:", ", ".join(sorted(missing)))
    passed = 0
    try:
        if db.active() != expected["snapshot_id"]:
            raise ValueError("Expected snapshot not active")
        print("Active snapshot: PASS")
        for section, chunk in sorted(cases.items()):
            question = f"What portfolio information is listed about {chunk.title}?"
            vector = embedder.embed(query_input(question))
            matches = db.matches(vector, min(settings.rag_top_k, 10))
            hit = any(
                match.source_table == chunk.source_table
                and match.source_id == chunk.source_id
                and match.similarity >= MIN_SIMILARITY
                for match in matches
            )
            passed += int(hit)
            print(f"Retrieval {section}: {'PASS' if hit else 'REVIEW'}")
    finally:
        db.close()
        embedder.close()
    print(f"Retrieval relevance: {passed}/{len(cases)}")
    if passed != len(cases):
        raise ValueError("Review failed retrieval probes before acceptance")

    # Three requests only, within the default per-peer minute limit.
    target = cases.get("projects") or next(iter(cases.values()))
    with TestClient(create_app(settings)) as client:
        question = f"What portfolio information is listed about {target.title}?"
        response = client.post("/api/v1/chat", json={"question": question})
        body = response.json()
        if response.status_code != 200 or body.get("status") != "answered":
            raise ValueError("Known-question chatbot smoke test failed")
        if not any(
            source["source_table"] == target.source_table
            and source["source_id"] == target.source_id
            for source in body["sources"]
        ):
            raise ValueError("Known question did not cite expected portfolio source")
        # Multiple chunks may share a title/id, so check each exact approved line.
        for source in body["sources"]:
            if not any(
                c.source_table == source["source_table"]
                and c.source_id == source["source_id"]
                and c.title == source["title"]
                and source["excerpt"] in c.content.splitlines()
                for c in chunks
            ):
                raise ValueError("Citation is not approved evidence")
        print("Grounded answer and citations: PASS")
        response = client.post(
            "/api/v1/chat", json={"question": "What is the orbital period of Neptune?"}
        )
        if (
            response.status_code != 200
            or response.json()["status"] != "insufficient_context"
        ):
            raise ValueError("Unrelated-question fallback failed")
        if response.json()["action"]["type"] != "contact_section":
            raise ValueError("Missing contact action")
        print("Unknown answer and contact fallback: PASS")
        response = client.post(
            "/api/v1/chat",
            json={"question": "I still need help", "needs_contact": True},
        )
        if response.status_code != 200 or response.json()["status"] != "contact":
            raise ValueError("Explicit contact fallback failed")
        print("Explicit email/contact handoff: PASS")
    print("Live AI evaluation: PASS")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Live evaluation failed: {type(error).__name__}")
        print("Review preceding checks.")
        raise SystemExit(1) from None
