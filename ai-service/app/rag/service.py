from app.rag.budget import Budget
from app.rag.providers import (
    GeminiEmbeddings,
    GeminiSelector,
    PortfolioDB,
    query_input,
)
from app.rag.schema import ChatRequest, ChatResponse, ContactAction, Source
from app.rag.security import contact_requested, unsafe

MIN_SIMILARITY = 0.40  # Initial threshold; calibrate using live relevance checks.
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
    # The model receives a bounded list of data records; only IDs can come back.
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
    sources, lines = [], []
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
        lines.append(f"{match.title} — {line} [{index}]")
    return ChatResponse(
        status="answered",
        answer="Here is the relevant portfolio information:\n\n" + "\n".join(lines),
        sources=sources,
    )


def chat(request: ChatRequest, settings, budget: Budget) -> ChatResponse:
    if unsafe(request.question) or any(unsafe(q) for q in request.previous_questions):
        return fallback("blocked")
    if request.needs_contact or contact_requested(request.question):
        return fallback("contact")
    if len(request.question) > settings.rag_max_question_length:
        return fallback("blocked")
    # Only previous user questions (not asserted assistant facts) are allowed.
    query = " | ".join([*request.previous_questions, request.question])
    embedder = GeminiEmbeddings(settings, budget)
    try:
        vector = embedder.embed(query_input(query))
    finally:
        embedder.close()
    db = PortfolioDB(settings)
    try:
        matches = db.matches(vector, min(settings.rag_top_k, 10))
    finally:
        db.close()

    # Initialize generation only when the corpus supplied plausible evidence.
    def choose(question, history, evidence):
        return GeminiSelector(settings, budget).choose(question, history, evidence)

    return answer_from_evidence(request, matches, choose)
