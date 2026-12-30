import hashlib
import json
import re
import textwrap
from collections.abc import Iterable

from app.rag.providers import FORMAT_VERSION, MODEL
from app.rag.schema import Chunk
from app.rag.security import unsafe

SOURCES = {
    "profiles": (
        (
            "id",
            "name",
            "headline",
            "roles",
            "tagline",
            "about_headline",
            "about_introduction",
            "about_descriptions",
        ),
        "id",
    ),
    "profile_identities": (("id", "title", "description", "interests"), "id"),
    "projects": (
        (
            "id",
            "title",
            "category",
            "description",
            "technologies",
            "status",
            "overview",
            "problem",
            "features",
            "architecture",
            "learnings",
        ),
        "id",
    ),
    "skill_categories": (("id", "title"), "id"),
    "skills": (("category_id", "id", "name", "stage"), "category_id,id"),
    "timeline_entries": (
        (
            "id",
            "kind",
            "title",
            "organization",
            "start_date",
            "end_date",
            "current",
            "employment_type",
            "description",
            "highlights",
            "technologies",
        ),
        "id",
    ),
}
URL = re.compile(r"https?://\S+", re.IGNORECASE)


def canonical(value) -> str:
    return json.dumps(
        value,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
        allow_nan=False,
    )


def digest(value) -> str:
    return hashlib.sha256(canonical(value).encode("utf-8")).hexdigest()


def clean(value) -> str:
    if value is None:
        return ""
    if isinstance(value, bool):
        return "yes" if value else "no"
    if isinstance(value, list):
        return "; ".join(filter(None, (clean(item) for item in value)))
    return " ".join(URL.sub("[link omitted]", str(value)).split())


def split_fields(fields: Iterable[tuple[str, object]]) -> list[str]:
    lines = []
    for label, value in fields:
        text = clean(value)
        if text:
            for part in textwrap.wrap(text, width=320):
                lines.append(f"{label}: {part}")
    return lines


def pack_lines(lines: list[str], limit: int = 1100) -> list[str]:
    chunks, current = [], []
    for line in lines:
        if current and len("\n".join([*current, line])) > limit:
            chunks.append("\n".join(current))
            current = []
        current.append(line)
    if current:
        chunks.append("\n".join(current))
    return chunks


def rehash(chunk: Chunk) -> Chunk:
    data = chunk.model_dump(exclude={"chunk_id"})
    return Chunk(chunk_id=digest(data), **data)


def build_chunks(rows: dict[str, list[dict]]) -> tuple[list[Chunk], int]:
    categories = {r["id"]: r["title"] for r in rows["skill_categories"]}
    output = []
    blocked = 0
    for table in SOURCES:
        if table == "skill_categories":
            continue
        for row in rows[table]:
            if table == "profiles":
                title, section = row["name"], "profile"
                fields = [
                    (key.replace("_", " ").title(), row.get(key))
                    for key in SOURCES[table][0]
                    if key != "id"
                ]
                source_id = row["id"]
            elif table == "profile_identities":
                title, section = row["title"], "profile"
                fields = [
                    (key.title(), row.get(key))
                    for key in ("title", "description", "interests")
                ]
                source_id = row["id"]
            elif table == "projects":
                title, section, source_id = row["title"], "projects", row["id"]
                fields = [
                    (key.title(), row.get(key))
                    for key in SOURCES[table][0]
                    if key != "id"
                ]
            elif table == "skills":
                title, section = row["name"], "skills"
                source_id = f"{row['category_id']}/{row['id']}"
                fields = [
                    ("Technology", row["name"]),
                    ("Category", categories[row["category_id"]]),
                    ("Learning stage", row["stage"]),
                ]
            else:
                title, source_id = row["title"], row["id"]
                section = {
                    "professional": "experience",
                    "education": "education",
                    "certification": "certifications",
                }[row["kind"]]
                fields = [
                    (key.replace("_", " ").title(), row.get(key))
                    for key in SOURCES[table][0]
                    if key not in ("id", "kind")
                ]
            # Check raw approved-field candidates before stripping URL patterns.
            if unsafe(canonical([title, fields])):
                blocked += 1
                continue
            title = clean(title)
            for ordinal, body in enumerate(pack_lines(split_fields(fields))):
                output.append(
                    rehash(
                        Chunk(
                            chunk_id="0" * 64,
                            source_table=table,
                            source_id=source_id,
                            section=section,
                            title=title,
                            content=body,
                            ordinal=ordinal,
                        )
                    )
                )
    return sorted(output, key=lambda c: c.chunk_id), blocked


def approved_chunks(raw: list[dict]) -> list[Chunk]:
    if not isinstance(raw, list) or not 1 <= len(raw) <= 1000:
        raise ValueError("Approval manifest must contain 1-1000 chunks")
    result = []
    for row in raw:
        chunk = Chunk.model_validate(row)
        if (
            unsafe(chunk.title + "\n" + chunk.content)
            or URL.search(chunk.title + "\n" + chunk.content)
            or not chunk.content.strip()
            or not chunk.title.strip()
        ):
            raise ValueError("Unsafe, empty or external-link content in manifest")
        result.append(rehash(chunk))
    result.sort(key=lambda c: c.chunk_id)
    if len({c.chunk_id for c in result}) != len(result):
        raise ValueError("Duplicate approved chunks")
    return result


def snapshot_id(chunks: list[Chunk]) -> str:
    return digest(
        {
            "format": FORMAT_VERSION,
            "model": MODEL,
            "chunks": [c.model_dump() for c in chunks],
        }
    )


def sql_text(value: str) -> str:
    # This is an owner-reviewed SQL export, not a runtime SQL endpoint.
    # UTF-8 hex encoding prevents text, quotes or delimiters becoming SQL.
    return "convert_from(decode('" + value.encode("utf-8").hex() + "','hex'),'UTF8')"
