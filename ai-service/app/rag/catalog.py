"""Read-only intersection of owner-approved evidence and current public records."""

from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

from app.rag.knowledge import SOURCES, approved_chunks, build_chunks, snapshot_id
from app.rag.schema import Chunk, Match

SECTIONS = (
    "profile",
    "projects",
    "skills",
    "experience",
    "education",
    "certifications",
)
CHUNK_COLUMNS = (
    "snapshot_id",
    "chunk_id",
    "source_table",
    "source_id",
    "section",
    "title",
    "content",
    "ordinal",
)


def identity(item):
    return item.source_table, item.source_id, item.section, item.title


@dataclass(frozen=True)
class Record:
    source_table: str
    source_id: str
    section: str
    title: str
    fields: dict[str, tuple[str, ...]]

    def value(self, label: str) -> str:
        return " ".join(line.partition(": ")[2] for line in self.fields.get(label, ()))


def records(chunks: list[Chunk]) -> dict[tuple[str, ...], Record]:
    grouped = defaultdict(lambda: defaultdict(list))
    for chunk in sorted(chunks, key=lambda c: (*identity(c), c.ordinal)):
        for line in chunk.content.splitlines():
            label, sep, value = line.partition(": ")
            if sep and label and value.strip():
                grouped[identity(chunk)][label].append(line)
    return {
        key: Record(*key, {label: tuple(lines) for label, lines in fields.items()})
        for key, fields in grouped.items()
    }


@dataclass(frozen=True)
class Catalog:
    approved: dict[tuple[str, ...], Record]
    current: dict[tuple[str, ...], Record]
    verified: tuple[Record, ...]
    blocked_rows: int = 0

    def filter_matches(self, matches: list[Match]) -> list[Match]:
        """Do not send even a stale or unapproved vector result to Gemini."""
        allowed = {
            identity(r): {line for lines in r.fields.values() for line in lines}
            for r in self.verified
        }
        result = []
        for match in matches:
            lines = allowed.get(identity(match), set())
            body = "\n".join(
                line for line in match.content.splitlines() if line in lines
            )
            if body:
                result.append(match.model_copy(update={"content": body}))
        return result


def reconcile(approved: list[Chunk], current: list[Chunk], blocked=0) -> Catalog:
    """A complete field must match verbatim on both sides, not just a fragment."""
    old, live = records(approved), records(current)
    verified = []
    for key, original in old.items():
        now = live.get(key)
        if now is None:
            continue
        fields = {
            label: lines
            for label, lines in original.fields.items()
            if now.fields.get(label) == lines
        }
        if fields:
            verified.append(Record(*key, fields))
    return Catalog(old, live, tuple(sorted(verified, key=identity)), blocked)


TABLES_BY_SECTION = {
    "profile": ("profiles", "profile_identities"),
    "projects": ("projects",),
    "skills": ("skill_categories", "skills"),
    "experience": ("timeline_entries",),
    "education": ("timeline_entries",),
    "certifications": ("timeline_entries",),
}


def load_catalog(db, section: str | None = None) -> Catalog:
    # All tables/columns/order clauses are application constants. Do not fetch
    # media, contact details, locations, URLs, or unapproved/private schemas.
    def read(table):
        columns, order = SOURCES[table]
        return db.rows(table, columns, order)

    # httpx.Client supports concurrent synchronous requests. Bound concurrency;
    # there is no persistent cache that could silently serve superseded records.
    with ThreadPoolExecutor(max_workers=4) as pool:
        active_future = pool.submit(
            db.rows, "dsn_ai_chunks", CHUNK_COLUMNS, "snapshot_id,chunk_id"
        )
        tables = TABLES_BY_SECTION.get(section, tuple(SOURCES))
        rows = {table: [] for table in SOURCES}
        rows.update(zip(tables, pool.map(read, tables), strict=True))
        raw = active_future.result()
    if not 1 <= len(raw) <= 1000:
        raise ValueError("Active approved corpus is missing or invalid")
    snapshots = {row["snapshot_id"] for row in raw}
    if len(snapshots) != 1 or db.active() not in snapshots:
        raise ValueError("Knowledge snapshot changed during read")
    approved = approved_chunks(
        [
            {key: value for key, value in row.items() if key != "snapshot_id"}
            for row in raw
        ]
    )
    if snapshot_id(approved) not in snapshots:
        raise ValueError("Active knowledge integrity check failed")
    if {row["chunk_id"] for row in raw} != {chunk.chunk_id for chunk in approved}:
        raise ValueError("Active chunk identity check failed")
    current, blocked = build_chunks(rows)
    return reconcile(approved, current, blocked)
