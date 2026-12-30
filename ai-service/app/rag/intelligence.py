"""Deterministic routing and citation rendering for verified public records."""

import re
import unicodedata
from dataclasses import dataclass

from app.rag.catalog import Catalog, Record
from app.rag.schema import ChatRequest, ChatResponse, Source


# No biography or project facts live in these rules. They only describe intents.
def normalize(text: str) -> str:
    return " ".join(
        re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", text).casefold())
    )


def has(text: str, phrase: str) -> bool:
    return f" {phrase} " in f" {text} "


def _words(value: str) -> set[str]:
    return set(value.split())


FILLER = _words(
    "a about all an and any are at be been being build built can completed "
    "continue could current currently describe detail details develop developed "
    "dhanush did do does done ds elaborate else experience explain for give had "
    "has have he her him his how i in information introduce introduction is it "
    "its kindly know knowledge knows list listed many me more my n of on or "
    "overview please portfolio provide s share she should show sn some studied "
    "study tell that the their them these they this those to use used using was "
    "were what when where which who whom will with work worked working works "
    "would you your"
)

SECTIONS = {
    "projects": {
        "project",
        "projects",
        "applications",
        "application",
        "portfolio work",
    },
    "skills": {"skill", "skills", "technology skills", "technical skills", "expertise"},
    "experience": {
        "experience",
        "employment",
        "career",
        "job",
        "jobs",
        "professional experience",
    },
    "education": {
        "education",
        "degree",
        "degrees",
        "academic",
        "studies",
        "qualification",
        "qualifications",
    },
    "certifications": {
        "certification",
        "certifications",
        "certificate",
        "certificates",
        "credentials",
    },
    "profile": {
        "profile",
        "background",
        "biography",
        "bio",
        "identity",
        "roles",
        "role",
    },
}
EXTRA = {
    "projects": _words(
        "academic ai application applications artificial coding creative "
        "developer development editing intelligence learning machine ml photo "
        "photography photos portfolio programming project projects software "
        "technical video work"
    ),
    "skills": _words(
        "ai artificial back backend cloud creative data database databases "
        "editing end engineering expertise front frontend intelligence languages "
        "learning level levels machine ml photography planned proficiency "
        "programming quality skill skills stack storage technical technologies "
        "technology testing tools used video"
    ),
    "experience": _words(
        "career company current currently employer employment experience job "
        "jobs organization position positions professional role roles work "
        "workplace"
    ),
    "education": _words(
        "academic college degree degrees education graduated graduation "
        "qualification qualifications school studies studying university"
    ),
    "certifications": _words(
        "certificate certificates certification certifications credentials "
        "earned professional"
    ),
    "profile": _words(
        "background bio biography himself identity introduction personal "
        "professional profile role roles yourself"
    ),
}
FIELDS = {
    "technologies": ("Technologies", "Technology"),
    "technology": ("Technologies", "Technology"),
    "technologies used": ("Technologies", "Technology"),
    "tech stack": ("Technologies", "Technology"),
    "architecture": ("Architecture",),
    "features": ("Features",),
    "feature": ("Features",),
    "problem": ("Problem",),
    "learnings": ("Learnings",),
    "learning stage": ("Learning stage",),
    "stage": ("Learning stage",),
    "proficiency": ("Learning stage",),
    "expert": ("Learning stage",),
    "status": ("Status",),
    "description": ("Description", "About Introduction"),
    "name": ("Name",),
    "roles": ("Roles",),
    "organization": ("Organization",),
    "employer": ("Organization",),
    "company": ("Organization",),
    "where does": ("Organization",),
    "dates": ("Start Date", "End Date", "Current"),
    "when": ("Start Date", "End Date", "Current"),
    "duration": ("Start Date", "End Date", "Current"),
}
FIELD_WORDS = set(" ".join(FIELDS).split()) | {
    "tech",
    "stack",
    "expertise",
    "level",
    "levels",
}
PROJECT_CATEGORIES = {
    "software": {"development", "ai-ml"},
    "development": {"development", "ai-ml"},
    "coding": {"development", "ai-ml"},
    "programming": {"development", "ai-ml"},
    "ai": {"ai-ml"},
    "machine learning": {"ai-ml"},
    "artificial intelligence": {"ai-ml"},
    "photography": {"photography"},
    "photo": {"photography"},
    "video": {"video-editing"},
    "editing": {"video-editing"},
    "creative": {"photography", "video-editing"},
}
SKILL_CATEGORIES = {
    "frontend": "frontend development",
    "front end": "frontend development",
    "backend": "backend development",
    "back end": "backend development",
    "ai": "ai machine learning",
    "machine learning": "ai machine learning",
    "database": "database storage",
    "databases": "database storage",
    "cloud": "cloud engineering tools",
    "tools": "cloud engineering tools",
    "testing": "testing quality",
    "creative": "photography video editing",
}
GREETING = re.compile(
    r"^(?:(?:hi|hello|hey|good morning|good afternoon|good evening)"
    r"(?: there| assistant| dsn| dhanush| dot)?"
    r"|(?:thank you|thanks)(?: very much| a lot)?(?: dot)?"
    r"|(?:how are you|who are you|what can you do)(?: dot)?)$"
)
FOLLOW = re.compile(
    r"^(?:tell me more|explain (?:more|it|them)|more details|elaborate|continue"
    r"|what about (?:it|them|that|those)|how does (?:it|that) work"
    r"|what (?:else|technologies|technology|features|architecture)"
    r"|which technologies)$"
)
PRIVATE = re.compile(
    r"\b(?:private|confidential|internal|nonpublic|non public|salary|personal phone"
    r"|home address|personal address|date of birth|passport|aadhar|aadhaar"
    r"|credit card|bank account|credentials|password|api key)\b"
)


def greeting(question: str) -> ChatResponse | None:
    text = normalize(question)
    if not GREETING.fullmatch(text):
        return None
    if text.startswith(("thanks", "thank you")):
        answer = (
            "You are welcome. Please let me know if you would like to "
            "explore another part of the portfolio."
        )
    else:
        answer = (
            "Hello. I am DSN's portfolio assistant. I can help you explore "
            "Dhanush's public projects, skills, professional experience, "
            "education and certifications. How may I assist you?"
        )
    return ChatResponse(status="answered", answer=answer)


def question_text(question: str) -> str:
    return re.sub(
        r"^(?:hi|hello|hey|good morning|good afternoon|good evening)[,!.:;\s]+",
        "",
        question.strip(),
        count=1,
        flags=re.I,
    )


def general_technology_question(text: str) -> bool:
    return bool(
        re.fullmatch(
            r"(?:what|which) technologies does "
            r"(?:dhanush(?: sn)?|he) use"
            r"(?: for software development)?",
            text,
        )
    )


def section_of(text: str) -> str | None:
    if general_technology_question(text):
        return "skills"
    if re.fullmatch(r"what is (?:his|dhanush s|your) name", text):
        return "profile"
    if (
        has(text, "current role")
        or has(text, "current employer")
        or has(text, "current job")
    ):
        return "experience"
    # Explicit content topic first; the word 'experience' is not simply discarded.
    for section, keywords in SECTIONS.items():
        if any(has(text, keyword) for keyword in keywords):
            return section
    if re.fullmatch(
        r"(?:who is|tell me about|introduce) (?:dhanush(?: sn)?|him|yourself)", text
    ):
        return "profile"
    if re.fullmatch(
        r"(?:where does|where is) (?:he|dhanush(?: sn)?) (?:work|working|employed)",
        text,
    ):
        return "experience"
    if re.fullmatch(
        r"(?:where did|where does) (?:he|dhanush(?: sn)?) (?:study|studied)", text
    ):
        return "education"
    return None


def fields_of(text: str) -> tuple[str, ...]:
    found = []
    for phrase, labels in FIELDS.items():
        if has(text, phrase):
            found.extend(labels)
    return tuple(dict.fromkeys(found))


def is_followup(text: str) -> bool:
    if FOLLOW.fullmatch(text):
        return True
    words = set(text.split())
    # A new named topic must not be replaced by an earlier question.
    return section_of(text) is None and (
        bool(words & {"it", "its", "them", "that", "those", "these"})
        or (bool(fields_of(text)) and not (words - FILLER - FIELD_WORDS))
    )


def meaningful(text: str) -> set[str]:
    return (
        set(text.split())
        - FILLER
        - FIELD_WORDS
        - {"skill", "skills", "project", "projects"}
    )


@dataclass(frozen=True)
class Intent:
    text: str
    context: str
    section: str | None
    fields: tuple[str, ...]
    followup: bool


def interpret(request: ChatRequest) -> Intent:
    text = normalize(question_text(request.question))
    followup = is_followup(text)
    context = ""
    if followup:
        for prior in reversed(request.previous_questions):
            candidate = normalize(question_text(prior))
            if (
                candidate
                and not GREETING.fullmatch(candidate)
                and not is_followup(candidate)
            ):
                context = candidate
                break
    return Intent(
        text,
        context,
        section_of(text) or section_of(context),
        fields_of(text),
        followup,
    )


def select_category(section: str, text: str, rows: list[Record]) -> list[Record]:
    if section == "projects":
        # More specific AI query takes precedence over general software.
        categories = set()
        for phrase, values in PROJECT_CATEGORIES.items():
            if has(text, phrase):
                categories.update(values)
        if any(
            has(text, phrase)
            for phrase in ("ai", "machine learning", "artificial intelligence")
        ):
            categories = {"ai-ml"}
        if categories:
            return [row for row in rows if row.value("Category") in categories]
    if section == "skills":
        categories = {
            value for phrase, value in SKILL_CATEGORIES.items() if has(text, phrase)
        }
        if categories:
            return [
                row for row in rows if normalize(row.value("Category")) in categories
            ]
    return rows


def aliases(row: Record) -> set[str]:
    values = {normalize(row.title), normalize(row.source_id.rsplit("/", 1)[-1])}
    if row.section == "projects":
        first = row.title.split()[0] if row.title.split() else ""
        if len(first) >= 3 and first.isalpha() and first.isupper():
            values.add(normalize(first))
    if row.section in ("experience", "education", "certifications"):
        values.add(normalize(row.value("Organization")))
    if row.section == "skills":
        values.add(normalize(row.value("Technology")))
    return {value for value in values if len(value) >= 2 and value not in FILLER}


def entity_matches(rows: list[Record], text: str) -> tuple[list[Record], set[str]]:
    hits = []
    covered = set()
    for row in rows:
        # The owner's name is a subject, not a topic match for every question.
        if row.source_table == "profiles":
            continue
        matches = {alias for alias in aliases(row) if has(text, alias)}
        if matches:
            hits.append(row)
            for match in matches:
                covered.update(match.split())
    return hits, covered


def _is_broad(section: str, text: str) -> bool:
    if section == "skills" and general_technology_question(text):
        return True
    return not (set(text.split()) - FILLER - FIELD_WORDS - EXTRA[section])


class Writer:
    def __init__(self):
        self.sources: list[Source] = []
        self._ids: dict[tuple, int] = {}
        self._chars = 0
        self.truncated = False

    def cite(self, record: Record, label: str) -> str:
        citations = []
        for line in record.fields.get(label, ()):
            key = (record.source_table, record.source_id, line)
            if key not in self._ids:
                number = len(self.sources) + 1
                self._ids[key] = number
                self.sources.append(
                    Source(
                        citation=number,
                        source_table=record.source_table,
                        source_id=record.source_id,
                        section=record.section,
                        title=record.title,
                        excerpt=line,
                    )
                )
            citations.append(f"[{self._ids[key]}]")
        return " ".join(citations)

    def field(self, record: Record, label: str, prefix="") -> str:
        value = record.value(label)
        if not value:
            return ""
        extra = sum(
            (record.source_table, record.source_id, line) not in self._ids
            for line in record.fields[label]
        )
        if len(self.sources) + extra > 48 or self._chars + len(value) > 8000:
            self.truncated = True
            return ""
        self._chars += len(value)
        self.cite(record, label)
        return f"{prefix}{value}".strip()

    def answer(self, heading: str, lines: list[str]) -> ChatResponse | None:
        if not lines or not self.sources:
            return None
        if self.truncated:
            heading += " Some additional verified details are available on request."
        return ChatResponse(
            status="answered",
            answer=heading + "\n\n" + "\n\n".join(lines),
            sources=self.sources,
        )


def balanced_skills(rows: list[Record]) -> list[Record]:
    groups: dict[str, list[Record]] = {}

    for row in rows:
        groups.setdefault(row.value("Category"), []).append(row)

    stage_order = {"used": 0, "learning": 1, "planned": 2}

    for group in groups.values():
        group.sort(key=lambda row: stage_order.get(row.value("Learning stage"), 3))

    ordered = []
    for index in range(max(map(len, groups.values()), default=0)):
        for group in groups.values():
            if index < len(group):
                ordered.append(group[index])

    return ordered


def render(
    rows: list[Record], section: str, fields: tuple[str, ...] = ()
) -> ChatResponse | None:
    if not rows:
        return None
    writer = Writer()
    lines = []
    limit = 12 if section == "skills" else 8
    display_rows = balanced_skills(rows) if section == "skills" else rows
    for row in display_rows[:limit]:
        if fields:
            pieces = [writer.field(row, label, f"{label}: ") for label in fields]
        elif section == "projects":
            labels = ("Description", "Technologies", "Status")
            pieces = [
                writer.field(row, label, "" if label == "Description" else f"{label}: ")
                for label in labels
            ]
        elif section == "skills":
            pieces = [
                writer.field(row, "Technology"),
                writer.field(row, "Learning stage", "Portfolio learning stage: "),
                writer.field(row, "Category", "Category: "),
            ]
        elif section in ("experience", "education", "certifications"):
            pieces = [
                writer.field(row, "Organization", "Organization: "),
                writer.field(row, "Description"),
                writer.field(row, "Current", "Current: "),
                writer.field(row, "Start Date", "Start date: "),
                writer.field(row, "End Date", "End date: "),
            ]
        else:
            labels = ("Name", "Roles", "About Introduction", "Description", "Interests")
            pieces = []
            for label in labels:
                if label == "About Introduction" and row.value(label):
                    statement = writer.field(row, label)
                    if statement:
                        pieces.append(
                            "Profile introduction (in the owner's own words): "
                            + statement
                        )
                else:
                    pieces.append(writer.field(row, label, f"{label}: "))
        pieces = [piece for piece in pieces if piece]
        if pieces:
            if section == "skills" and pieces[0] == row.title:
                lines.append("\n".join(pieces))
            else:
                lines.append(f"{row.title}\n" + "\n".join(pieces))
    headings = {
        "projects": (
            "Certainly. The following projects are documented in the "
            "verified public portfolio:"
        ),
        "skills": (
            "The portfolio lists the following skills and their "
            "recorded learning stages:"
        ),
        "experience": "The verified professional experience includes:",
        "education": "The verified education information includes:",
        "certifications": "The verified certifications include:",
        "profile": "Here is an introduction based on the verified public portfolio:",
    }
    if fields:
        heading = (
            "Certainly. The verified portfolio provides the following information:"
        )
    else:
        heading = headings[section]
    if len(rows) > limit:
        heading += (
            f" Here are up to {limit} entries; ask about a specific category "
            "or item for more."
        )
    return writer.answer(heading, lines)


def direct(intent: Intent, catalog: Catalog) -> ChatResponse | None:
    text = intent.text
    target = intent.context if intent.followup and intent.context else text
    section = intent.section
    rows = [r for r in catalog.verified if section is None or r.section == section]
    if intent.followup and (set(text.split()) - FILLER - FIELD_WORDS):
        return None  # A new substantive detail must not be silently ignored.
    if section == "experience" and (
        has(text, "current") or has(text, "currently") or has(text, "where does")
    ):
        rows = [r for r in rows if r.value("Current") == "yes"]
    if section == "projects" and not intent.followup:
        # Exact technology-filter requests are answered from verified project
        # technology fields rather than semantically substituting another tool.
        scope = select_category("projects", text, rows)
        if any(
            has(text, word) for word in ("using", "use", "with", "in", "built", "uses")
        ):
            terms = (
                set(text.split()) - FILLER - EXTRA["projects"] - FIELD_WORDS - {"uses"}
            )
            if terms:
                hit = [
                    r
                    for r in scope
                    if terms <= set(normalize(r.value("Technologies")).split())
                ]
                if hit:
                    return render(hit, "projects", intent.fields)
    # On unqualified follow-ups inherit the exact previous target, not its facts.
    candidates, covered = entity_matches(rows, target)
    if candidates:
        sections = {r.section for r in candidates}
        remaining = set(target.split()) - FILLER - FIELD_WORDS - covered
        remaining -= set().union(*(EXTRA[s] for s in sections))
        if not remaining and len(sections) == 1:
            chosen = next(iter(sections))
            fields = intent.fields
            if (
                chosen == "projects"
                and not fields
                and (
                    intent.followup
                    or has(text, "detail")
                    or has(text, "details")
                    or has(text, "explain")
                )
            ):
                fields = (
                    "Description",
                    "Overview",
                    "Features",
                    "Technologies",
                    "Architecture",
                    "Status",
                )
            return render(select_category(chosen, target, candidates), chosen, fields)
    if section and _is_broad(section, target):
        fields = intent.fields
        if section == "skills" and general_technology_question(target):
            rows = [
                row
                for row in rows
                if row.value("Learning stage") == "used"
                and normalize(row.value("Category")) != "photography video editing"
            ]
            fields = ()
        if section == "projects" and intent.followup and not fields:
            fields = ("Overview", "Features", "Architecture", "Description")
        return render(select_category(section, target, rows), section, fields)
    return None


def clarify() -> ChatResponse:
    return ChatResponse(
        status="insufficient_context",
        answer=(
            "Could you please specify which project, skill, experience, "
            "education entry or certification you would like me to explain?"
        ),
    )
