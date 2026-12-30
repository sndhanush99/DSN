"""Read-only owner-run audit. No embeddings, Gemini calls, writes, or secrets."""

import argparse
import sys
from collections import Counter

from app.core.config import get_settings
from app.rag.catalog import SECTIONS, Catalog, load_catalog
from app.rag.intelligence import direct, interpret
from app.rag.providers import PortfolioDB
from app.rag.schema import ChatRequest


def audit(catalog: Catalog, details: bool = False) -> bool:
    verified = {
        (r.source_table, r.source_id, r.section, r.title): r for r in catalog.verified
    }
    changes = Counter()
    print("Section | approved records | current eligible records | verified records")
    for section in SECTIONS:
        counts = [
            sum(key[2] == section for key in records)
            for records in (catalog.approved, catalog.current, verified)
        ]
        print(section, "|", " | ".join(map(str, counts)))
    for key in sorted(catalog.approved.keys() | catalog.current.keys()):
        old = catalog.approved.get(key)
        new = catalog.current.get(key)
        if old is None:
            changes["current_only"] += 1
            if details:
                print("NEW OR UNAPPROVED RECORD:", key[0], key[1])
        elif new is None:
            changes["approved_only"] += 1
            if details:
                print("MISSING OR RETITLED RECORD:", key[0], key[1])
        else:
            for label in sorted(old.fields.keys() | new.fields.keys()):
                if old.fields.get(label) != new.fields.get(label):
                    changes["changed_or_unapproved_fields"] += 1
                    if details:
                        print("FIELD REQUIRES REVIEW:", key[0], key[1], label)
    print("Suspicious current records excluded:", catalog.blocked_rows)
    print(
        "Record/field differences (including possible intentional redactions):",
        dict(changes),
    )
    return not changes and catalog.blocked_rows == 0


def direct_probes(catalog: Catalog) -> bool:
    questions = (
        ("profile", "Who is Dhanush?", ()),
        ("projects", "Explain his software projects", ()),
        ("skills", "What are his skills?", ()),
        ("experience", "Tell me about his professional experience", ()),
        ("education", "What is his education?", ()),
        ("certifications", "What certifications does he have?", ()),
        (
            "projects",
            "What technologies did he use?",
            ("Explain his software projects",),
        ),
    )
    print("\nStructured live retrieval (AI provider calls: 0)")
    ok = True
    for section, question, history in questions:
        response = direct(
            interpret(ChatRequest(question=question, previous_questions=list(history))),
            catalog,
        )
        passed = bool(
            response
            and response.status == "answered"
            and response.sources
            and all(source.section == section for source in response.sources)
            and response.action is None
        )
        print(f"{question}: {'PASS' if passed else 'REVIEW'}")
        ok &= passed
    return ok


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--details",
        action="store_true",
        help="Print public source IDs and field labels only.",
    )
    args = parser.parse_args()
    db = PortfolioDB(get_settings())
    try:
        catalog = load_catalog(db)
    finally:
        db.close()
    accurate = audit(catalog, args.details)
    ready = direct_probes(catalog)
    if accurate and ready:
        print("\nLIVE CORPUS AND STRUCTURED CHAT: PASS")
        return 0
    print("\nREVIEW REQUIRED: compare the indicated records with the public portfolio.")
    print("No data, schema, embeddings, Git state or approval manifest was changed.")
    return 2


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:
        print("Read-only audit failed:", type(error).__name__)
        sys.exit(1)
