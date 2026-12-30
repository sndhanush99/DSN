import logging

from app.rag.budget import Budget
from app.rag.catalog import load_catalog
from app.rag.intelligence import (
    PRIVATE,
    aliases,
    clarify,
    direct,
    greeting,
    has,
    interpret,
    meaningful,
    normalize,
    select_category,
)
from app.rag.providers import (
    GeminiEmbeddings,
    GeminiSelector,
    PortfolioDB,
    query_input,
)
from app.rag.schema import ChatRequest, ChatResponse, ContactAction, Source
from app.rag.security import contact_requested, unsafe

LOGGER = logging.getLogger(__name__)

MIN_SIMILARITY = 0.40  # Unchanged; exact structured lookup does not depend on vectors.
MAX_EVIDENCE_CHARS = 6500


def fallback(status="insufficient_context") -> ChatResponse:
    messages = {
        "insufficient_context": (
            "I don't have enough verified portfolio information to answer that. "
            "You can contact Dhanush by email for more details."
        ),
        "contact": "Please contact Dhanush by email to discuss your question.",
        "blocked": "I can only help with approved public portfolio information.",
        "unavailable": (
            "The assistant is temporarily unavailable. Please contact Dhanush by email."
        ),
        "rate_limited": (
            "The assistant has reached its current usage limit. Please try again "
            "later or contact Dhanush by email."
        ),
    }
    return ChatResponse(status=status, answer=messages[status], action=ContactAction())


def answer_from_evidence(request, matches, choose) -> ChatResponse:
    # The model receives only bounded, active, currently verified excerpts.
    evidence, lookup = [], {}
    used = 0
    for match in matches:
        if match.similarity < MIN_SIMILARITY or unsafe(match.title + match.content):
            continue
        for line in match.content.splitlines():
            line = line.strip()
            if not line or used + len(line) + len(match.title) > MAX_EVIDENCE_CHARS:
                continue
            number = len(evidence) + 1
            lookup[number] = (match, line)
            evidence.append({"id": number, "title": match.title, "text": line})
            used += len(line) + len(match.title)
    if not evidence:
        return fallback()
    selection = choose(request.question, request.previous_questions, evidence)
    if (
        not selection.evidence_ids
        or len(set(selection.evidence_ids)) != len(selection.evidence_ids)
        or any(i not in lookup for i in selection.evidence_ids)
    ):
        return fallback()
    sources, groups = [], {}
    for index, number in enumerate(selection.evidence_ids, 1):
        match, line = lookup[number]
        sources.append(
            Source(
                citation=index,
                source_table=match.source_table,
                source_id=match.source_id,
                section=match.section,
                title=match.title,
                excerpt=line,
            )
        )
        label, sep, value = line.partition(": ")
        if sep and label in {"Description", "Overview", "About Introduction"}:
            display = value
        elif sep and label == "Learning stage":
            display = f"Portfolio learning stage: {value}"
        else:
            display = line
        groups.setdefault(
            (match.source_table, match.source_id, match.title), []
        ).append(display)
    return ChatResponse(
        status="answered",
        answer="Based on the verified public portfolio:\n\n"
        + "\n\n".join(
            title + "\n" + "\n".join(lines) for (_, _, title), lines in groups.items()
        ),
        sources=sources,
    )


def relevant_records(intent, catalog):
    """Constrain semantic retrieval to a plausible current topic before AI calls."""
    target = intent.context if intent.followup and intent.context else intent.text
    rows = [
        row
        for row in catalog.verified
        if not intent.section or row.section == intent.section
    ]
    if intent.section:
        rows = select_category(intent.section, target, rows)
    terms = meaningful(target)
    if not terms:
        return []
    result = []
    for row in rows:
        if intent.fields and not any(label in row.fields for label in intent.fields):
            continue
        # Exact titles or overlap with several substantive terms. A single
        # unknown technology cannot be replaced by an unrelated project.
        text = normalize(
            " ".join([row.title, *(row.value(label) for label in row.fields)])
        )
        distinctive = terms - {
            "software",
            "development",
            "technical",
            "professional",
            "academic",
            "ai",
            "ml",
            "machine",
            "learning",
        }
        named = (
            {
                token
                for alias in aliases(row)
                if has(target, alias)
                for token in alias.split()
            }
            if row.source_table != "profiles"
            else set()
        )
        remainder = distinctive - named
        if intent.followup and meaningful(intent.text) - set(text.split()):
            continue
        if (
            named
            and (not remainder or remainder <= set(text.split()))
            or distinctive
            and (
                (overlap := distinctive & set(text.split()))
                and len(overlap) >= min(2, len(distinctive))
                and len(overlap) / len(distinctive) >= 0.60
            )
        ):
            result.append(row)
    return result


def chat(request: ChatRequest, settings, budget: Budget) -> ChatResponse:
    if unsafe(request.question) or any(unsafe(q) for q in request.previous_questions):
        return fallback("blocked")
    if PRIVATE.search(normalize(request.question)) or any(
        PRIVATE.search(normalize(q)) for q in request.previous_questions
    ):
        return fallback("blocked")
    if request.needs_contact or contact_requested(request.question):
        return fallback("contact")
    if len(request.question) > settings.rag_max_question_length:
        return fallback("blocked")
    if response := greeting(request.question):
        return response
    intent = interpret(request)
    if intent.followup and not intent.context and not meaningful(intent.text):
        return clarify()
    db = PortfolioDB(settings)
    try:
        catalog = load_catalog(db, intent.section)
        if response := direct(intent, catalog):
            return response
        plausible = relevant_records(intent, catalog)
        if not plausible:
            return fallback()
        # Public production is deterministic by default. Do not send visitor
        # input or corpus excerpts to Gemini unless an approved preview enables it.
        if getattr(settings, "semantic_mode", "local") == "disabled" or (
            getattr(settings, "app_env", "development") == "production"
            and getattr(settings, "semantic_mode", "local") != "approved_preview"
        ):
            return fallback()
        # The latest question is primary; add only necessary reference context.
        query = request.question
        if intent.context:
            query += f" | prior topic: {intent.context}"
        embedder = GeminiEmbeddings(settings, budget)
        try:
            vector = embedder.embed(query_input(query))
            LOGGER.info("AI_SEMANTIC_EMBEDDING_OK")
        finally:
            embedder.close()
        allowed = {(r.source_table, r.source_id, r.section, r.title) for r in plausible}
        matches = [
            match
            for match in catalog.filter_matches(
                db.matches(vector, min(settings.rag_top_k, 10))
            )
            if (match.source_table, match.source_id, match.section, match.title)
            in allowed
        ]
        if intent.fields:
            matches = [
                match.model_copy(
                    update={
                        "content": "\n".join(
                            line
                            for line in match.content.splitlines()
                            if line.partition(": ")[0] in intent.fields
                        )
                    }
                )
                for match in matches
            ]
    finally:
        db.close()

    def choose(question, _history, evidence):
        # Do not include unrelated historical questions or unverified records.
        selected = GeminiSelector(settings, budget).choose(
            question, [intent.context] if intent.context else [], evidence
        )
        LOGGER.info("AI_SEMANTIC_SELECTION_OK")
        return selected

    return answer_from_evidence(request, matches, choose)
