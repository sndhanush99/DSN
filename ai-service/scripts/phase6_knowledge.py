"""Owner-run preparation, approved embedding, SQL export. No privileged API key."""

import argparse
import json
import time
from collections import Counter
from pathlib import Path

from app.core.config import get_settings
from app.rag.budget import Budget, QuotaExceeded
from app.rag.knowledge import (
    SOURCES,
    approved_chunks,
    build_chunks,
    digest,
    snapshot_id,
    sql_text,
)
from app.rag.providers import (
    DIMENSIONS,
    FORMAT_VERSION,
    MODEL,
    GeminiEmbeddings,
    PortfolioDB,
    document_input,
    verify_vector,
)

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / ".phase6-work"
MANIFEST = WORK / "public-candidates.json"
SQL = WORK / "apply-knowledge.sql"
RECEIPT = WORK / "expected-snapshot.json"
MIGRATION = (
    ROOT.parent / "supabase/migrations/20261229130000_ai_portfolio_knowledge.sql"
)


def atomic_json(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")
    temp.replace(path)


def prepare() -> None:
    db = PortfolioDB(get_settings())
    try:
        rows = {
            table: db.rows(table, columns, order)
            for table, (columns, order) in SOURCES.items()
        }
    finally:
        db.close()
    chunks, blocked = build_chunks(rows)
    if not chunks:
        raise ValueError("No eligible public content")
    atomic_json(MANIFEST, [c.model_dump() for c in chunks])
    print("Public candidate counts:", dict(Counter(c.section for c in chunks)))
    print("Suspicious records excluded:", blocked)
    print("Candidates:", len(chunks))
    print("Review the manifest locally before any external embedding:", MANIFEST)


def embed_and_export(include_migration: bool) -> None:
    chunks = approved_chunks(json.loads(MANIFEST.read_text(encoding="utf-8-sig")))
    snapshot = snapshot_id(chunks)
    cache = WORK / "embeddings"
    cache.mkdir(parents=True, exist_ok=True)
    embedder = GeminiEmbeddings(get_settings(), Budget(WORK / "usage.sqlite3"))
    rows = []
    generated = reused = 0
    try:
        for index, chunk in enumerate(chunks, 1):
            key = digest(
                {
                    "model": MODEL,
                    "format": FORMAT_VERSION,
                    "dimensions": DIMENSIONS,
                    "input": document_input(chunk.title, chunk.content),
                }
            )
            path = cache / f"{key}.json"
            if path.exists():
                vector = verify_vector(json.loads(path.read_text(encoding="utf-8")))
                reused += 1
            else:
                while True:
                    try:
                        formatted = document_input(chunk.title, chunk.content)
                        vector = embedder.embed(formatted)
                        break
                    except QuotaExceeded as limit:
                        if limit.retry_after > 65:
                            raise
                        print("Waiting for local minute budget...", flush=True)
                        time.sleep(limit.retry_after)
                atomic_json(path, vector)
                generated += 1
            # Validated finite numeric values only; pgvector stores float32.
            compact_vector = "[" + ",".join(format(v, ".9g") for v in vector) + "]"
            values = [
                sql_text(snapshot),
                sql_text(chunk.chunk_id),
                sql_text(chunk.source_table),
                sql_text(chunk.source_id),
                sql_text(chunk.section),
                sql_text(chunk.title),
                sql_text(chunk.content),
                str(chunk.ordinal),
                "'" + compact_vector + "'::extensions.vector",
            ]
            rows.append("(" + ",".join(values) + ")")
            print(f"Prepared {index}/{len(chunks)}", flush=True)
    finally:
        embedder.close()

    # Idempotent snapshot insert and activation, with all-or-nothing commit.
    statements = ["BEGIN;"]
    if include_migration:
        statements.append(MIGRATION.read_text(encoding="utf-8"))
    statements.append(
        "INSERT INTO dsn_private.ai_snapshots "
        "(snapshot_id,embedding_model,embedding_dimensions,format_version,chunk_count) "
        f"VALUES ('{snapshot}','{MODEL}',{DIMENSIONS},"
        f"'{FORMAT_VERSION}',{len(chunks)}) "
        "ON CONFLICT (snapshot_id) DO NOTHING;"
    )
    for offset in range(0, len(rows), 30):
        statements.append(
            "INSERT INTO public.dsn_ai_chunks "
            "(snapshot_id,chunk_id,source_table,source_id,section,"
            "title,content,ordinal,embedding)"
            " VALUES\n"
            + ",\n".join(rows[offset : offset + 30])
            + "\nON CONFLICT (snapshot_id, chunk_id) DO NOTHING;"
        )
    statements.append(f"""
DO $check$
BEGIN
    IF (SELECT count(*) FROM public.dsn_ai_chunks WHERE snapshot_id = '{snapshot}')
       <> {len(chunks)} THEN
        RAISE EXCEPTION 'Unexpected snapshot chunk count';
    END IF;
    IF EXISTS (
        SELECT 1 FROM dsn_private.ai_snapshots
        WHERE snapshot_id = '{snapshot}' AND chunk_count <> {len(chunks)}
    ) THEN
        RAISE EXCEPTION 'Snapshot metadata mismatch';
    END IF;
END
$check$;
INSERT INTO public.dsn_ai_active_snapshot (singleton,snapshot_id)
VALUES (true,'{snapshot}')
ON CONFLICT (singleton) DO UPDATE SET snapshot_id = EXCLUDED.snapshot_id;
NOTIFY pgrst, 'reload schema';
SELECT '{snapshot}' AS activated_snapshot, {len(chunks)} AS expected_chunks,
       (SELECT count(*) FROM public.dsn_ai_chunks
        WHERE snapshot_id = '{snapshot}') AS actual_chunks;
""")
    verify_sql = ROOT / "docs/verify-ai-database.sql"
    statements.append(verify_sql.read_text(encoding="utf-8"))
    statements.append("COMMIT;")
    SQL.write_text("\n".join(statements), encoding="utf-8")
    atomic_json(RECEIPT, {"snapshot_id": snapshot, "chunk_count": len(chunks)})
    print(f"Approved snapshot: {snapshot}")
    print(f"Chunks: {len(chunks)}; new embeddings: {generated}; cached: {reused}")
    print("SQL export:", SQL)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["prepare", "export"])
    parser.add_argument("--approve-public", action="store_true")
    parser.add_argument("--include-migration", action="store_true")
    parser.add_argument("--replace-preview", action="store_true")
    args = parser.parse_args()
    if args.action == "prepare":
        if MANIFEST.exists() and not args.replace_preview:
            print("Existing preview preserved. Use --replace-preview for a fresh read.")
            return
        prepare()
    elif args.approve_public:
        embed_and_export(args.include_migration)
    else:
        raise SystemExit("Review manifest and explicitly pass --approve-public.")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Knowledge operation failed: {type(error).__name__}")
        if isinstance(error, QuotaExceeded):
            print(f"Retry after approximately {error.retry_after} seconds.")
        raise SystemExit(1) from None
