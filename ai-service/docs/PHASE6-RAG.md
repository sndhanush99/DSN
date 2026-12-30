# DSN Phase 6: Gemini portfolio assistant

## Architecture and contract

The existing FastAPI app factory registers a new router; the existing health
endpoint and Swagger contract remain intact. No Angular or Express contract
changes are part of this phase.

```text
Reviewed Supabase public records
  -> explicit column allowlist + deterministic text chunks
  -> local owner-reviewed manifest
  -> Gemini Embedding 2 (768 dimensions)
  -> versioned pgvector corpus + active snapshot
Visitor -> POST /api/v1/chat -> validation and quotas
  -> question embedding -> read-only cosine RPC
  -> LangChain + Gemini 3.5 Flash-Lite -> selected evidence IDs
  -> server-rendered approved excerpts with citations
  -> contact section action if unavailable/unanswered/not helpful
```

### POST /api/v1/chat

Request JSON:

```json
{
  "question": "What software projects are in the portfolio?",
  "previous_questions": [],
  "needs_contact": false
}
```

- Question is 1–500 characters (the configured smaller limit also applies).
- At most two prior user questions, each 1–250 characters. No server-side
  transcript store and no previous assistant messages accepted.
- Maximum wire body 8 KiB.
- `needs_contact: true` is the explicit not-helpful/contact handoff.
- Answer text is plain text; render with escaping rather than innerHTML.
- Source objects contain `citation`, `source_table`, `source_id`,
  `section`, `title`, `excerpt`. References are stable database identifiers,
  not fabricated URLs; Phase 7 maps section/source IDs to actual Angular routes.
- A returned action has fixed `type: "contact_section"`, `target: "contact"`
  and `label: "Contact Dhanush by email"`. The Angular application will route
  to its real contact section (or its separately approved mail link).
  The service never sends email or invents an address.

Example fallback:

```json
{
  "status": "insufficient_context",
  "answer": "I don't have enough verified portfolio information to answer that. You can contact Dhanush by email for more details.",
  "sources": [],
  "action": {
    "type": "contact_section",
    "target": "contact",
    "label": "Contact Dhanush by email"
  }
}
```

HTTP 200: answered, insufficient_context, contact or blocked.
422: invalid input, no submitted text echoed. 413: body too large.
429: rate limited (Retry-After header), 503: provider/service unavailable.
Both 429/503 return a safe structured contact fallback.

## Knowledge and permissions

One new migration: `20261229130000_ai_portfolio_knowledge.sql`.
It creates private snapshot metadata, two public-read tables restricted by RLS,
and an invoker-only similarity RPC. Only the current approved corpus can be
read by public API roles. Approved public text and vectors are intentionally
readable; these are not private data stores. No write grants for anon or
authenticated, no service role key, no security-definer RPC. Exact cosine search
is sufficient for the initial small corpus; the primary key indexes the snapshot
prefix. No approximate index or new model is needed until scale warrants it.

The local manifest allowlists profile, identities, projects (four categories),
skills (including learning stage and category), and timeline entries (experience,
education, certifications). Image/audio files and external links are not
fetched or embedded. Asset paths and database timestamps are omitted.
Professional descriptions must be reviewed manually before Google receives them.
No confidential employer information may be included.

The embedder uses the official Embedding 2 asymmetric question/document prompt
format rather than the unsupported Embedding 1 task_type parameter.
A fixed model/format/dimension is enforced, vector values must be finite and
normalized, and content-derived SHA-256 IDs deduplicate snapshots. Local cached
embeddings make interrupted exports resumable. Repeated imports use ON CONFLICT
DO NOTHING, then atomically activate the approved snapshot. The previous
snapshot is no longer publicly readable; historical rows are retained rather
than destructively deleted. Retention/purge requires a separate owner-approved
operation. Do not ingest sensitive data expecting later deletion.

Generated SQL only uses fixed identifiers and hex-encoded UTF-8 for data.
It is for owner execution in SQL Editor, never an exposed endpoint. The migration
and SQL assertions are run in the same transaction on first install. Record
the migration in the linked Supabase migration history after verifying successful
application, not before. For a later refreshed corpus use the runner -Refresh,
which does not repeat the migration.

## Safety and quotas

Gemini selects numbered evidence; the server renders only validated excerpts
from retrieved approved chunks. This avoids unconstrained generated answer
text, but cannot guarantee relevance or completeness. Initial cosine floor
0.40, top-k 5 (up to 10), bounded evidence, at most five selected facts.
Calibrate with live tests. The assistant cannot browse, execute tools, read
files, send email or write the DB. Pattern-based input checks are defense in
depth, not comprehensive prompt-injection detection. LangSmith tracing is
disabled during generation. Provider errors are not returned; no prompt,
credentials, raw generated response or portfolio text is logged by this code.
No retries initiated by application logic; provider libraries are configured
to minimize automatic retries. Provider limits may still change.

Local rolling 60-second and 24-hour SQLite budgets are shared across processes
using the same local file. Limits: chat and generation 10 RPM / 400 per 24h;
embedding 60 RPM / 800 per 24h; peer 4 RPM / 60 per 24h. Input byte budgets
add guardrails but are estimates, not exact provider token accounting. Direct
peer address is hashed; do not trust forwarded headers without a verified
proxy. Local budget does not cover requests made by other tools/projects.
SQLite is not a distributed or ephemeral-serverless quota solution. Phase 7/9
must implement shared quota storage, trusted proxy handling, frontend privacy
notice, abuse monitoring, provider timeout/latency evaluation, and deployment
testing. Keep the project on the free tier with no billing and verify quota
changes in AI Studio. Free-tier Google requests can be used to improve
products; visitors must not submit private or sensitive information.

Local `.phase6-work/` holds preview, vectors, usage DB, expected snapshot receipt
and generated SQL, ignored in Git. Keep it and all secrets off unauthorized
employer-managed/cloud-synchronized storage. No privileged credentials are
needed for the public runtime. Do not put private keys in frontend code.

## Local development and acceptance

From ai-service:

```powershell
& .\.venv\Scripts\python.exe -m pytest tests -q --cov=app --cov-report=term-missing
& .\.venv\Scripts\python.exe -m scripts.phase6_live
& .\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000
```

Existing health / docs / redoc / openapi endpoints unchanged. The local live
evaluation runs known-source retrieval checks by section, one cited known
answer, one unrelated question and one explicit contact handoff. If a probe
fails, report it instead of declaring readiness; review sample query, context,
threshold, API quota or latency. Do not lower quality thresholds to hide failure.
Automated tests mock external providers. Suggested minimum for this extension:
80% combined statement/branch coverage, with actual measured values in handover.

Final validation: code quality, compilation, automated suite and coverage,
dependency integrity/audit, DB assertions and live retrieval/chat, backend
regression tests, branch/credential/whitespace scan, migration history
alignment. No production readiness claim until deployment. No commits or
pushes in this package. Recommended commit after acceptance:
`feat(ai): implement Gemini-powered portfolio RAG assistant`.

Provider documentation:
- https://ai.google.dev/gemini-api/docs/embeddings
- https://ai.google.dev/gemini-api/docs/pricing
- https://docs.langchain.com/oss/python/integrations/chat/google_generative_ai
- https://supabase.com/docs/guides/database/functions
