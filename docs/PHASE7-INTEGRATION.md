# DSN — Phase 7 full-stack integration

## Status and scope

Baseline: `5c6eee847f9e804c98b8b406028838492146416b` on `feature/full-stack-integration`; no Git commit, push, merge, migration reapplication, schema modification or knowledge reingestion is part of this package. User-reported Phase 7 preflight: 8 repository parity and 8 HTTP parity checks passed.

The candidate was statically checked for TypeScript syntax and relative imports, changed Python syntax, JSON parsing, credential-pattern matches, whitespace, and unchanged migrations. Dependency-backed tests and builds could not be executed in the archive workspace. This is a source integration candidate. It must pass the local automated, live, and manual browser gates before completion or Git handover. No remote credentials are included.

## Runtime architecture

```mermaid
flowchart LR
    UI[Angular :4200] -->|/api/v1 same origin| PROXY[Angular dev proxy]
    PROXY -->|JSON| API[Express :3000]
    API -->|Existing validated repositories| DB[(Supabase PostgreSQL)]
    API -->|Authorized bounded POST /api/v1/chat| AI[FastAPI :8000]
    AI -->|Semantic retrieval| DB
    AI -->|Embedding query and selection| GEM[Gemini]
    UI -->|User-composed email| MAIL[Local mail client]
```

Angular's root PortfolioStore lazily loads each of the six collections once per app session, shares in-flight requests and caches successful results. Projects already contain full detail and gallery fields, so list and detail views share the same snapshot. On refresh, data is requested again. API failure is shown rather than silently falling back to hardcoded projects or timeline records. Hero brand text and existing portrait paths remain visible during loading/error; successful profile responses replace them. Old static content modules are retained as test fixtures, not as the runtime portfolio source.

Express remains the only browser-facing API. It validates chat input with Zod, restricts body size, applies an additional per-IP cap, authenticates the server-to-server hop, bounds the response, prevents redirects and applies a deadline. Global and per-peer FastAPI budgets, existing RAG, contact fallback and provider protections remain intact. The local proxy token is generated for each startup in process memory and inherited only by the service processes; no token is printed, written to Git or sent to the browser. Authenticated Express supplies a pseudonymous digest based on its socket peer; untrusted forwarding headers are ignored. FastAPI refuses chat in production without a shared token. Production additionally requires an HTTPS configured AI origin; deployment, durable shared quota storage, trust-proxy configuration and hosting limits are deferred.

Chat statuses on the public API: successful grounded/contact/blocked/unknown answers return the standard success envelope. Upstream quota failures map to 429 with a bounded Retry-After; unavailable maps to 503; invalid provider response to 502; expired deadline to 504. No upstream diagnostics or question contents are logged by the existing sanitized logger. The UI never renders HTML from responses. Citation links derive from allowlisted portfolio sections and verified portfolio IDs, never from generated URLs. Chat history is memory-only, last six turns shown, at most the previous two answered user questions (250 characters each) sent. No automatic retries. Clear cancels the client subscription, but already-started provider work may finish; it does not reset the server quota or the UI cooldown.

Contact stays mailto-first. Resend delivery is disabled in the startup environment and example template. No sender domain purchase or email provider call.

## Local startup

Prerequisites from the supplied Windows preflight: existing working `frontend/node_modules`, `backend/node_modules`, `backend/.env`, `ai-service/.env`, and `ai-service/.venv/Scripts/python.exe`. Backend declares Node 24.x; use Node 24 for the supported backend runtime when available (the previously verified user's Node 26 may work but is outside that declared major). Python 3.14.7 and existing frozen dependencies are required.

Keep existing backend .env Supabase URL and publishable key. Keep FastAPI .env Gemini key, model configuration, Supabase URL and publishable key. Never copy real credentials into example files or chat. The dev launcher sets the following process-scoped overrides without modifying local .env files:

| Key | Local value |
|---|---|
| PORTFOLIO_DATA_SOURCE | supabase |
| CONTACT_ENABLED | false |
| AI_ENABLED | true |
| AI_SERVICE_URL | http://127.0.0.1:8000 |
| AI_PROXY_TOKEN | Random shared process-only token |
| AI_TIMEOUT_MS | 90000 |
| CORS_ORIGINS | http://localhost:4200,http://localhost:3000,http://127.0.0.1:3000 |
| PORT / APP_PORT | 3000 / 8000 |
| NODE_ENV / APP_ENV | development |

From repository root in PowerShell:

```powershell
& .\scripts\dev.ps1
```

The script refuses occupied ports. It starts FastAPI, waits for health, starts Express and checks a real Supabase profile read, then starts Angular and verifies the same-origin proxy. Each service runs in its own PowerShell window. Stop with Ctrl+C in each window. If script execution policy blocks the local script, inspect it first and run with a process-scoped execution policy only; never change the machine-wide policy.

URLs: Angular `http://localhost:4200`, backend `http://127.0.0.1:3000/health`, Swagger `http://localhost:3000/api-docs/`, private AI health `http://127.0.0.1:8000/health`.

## Chat lifecycle

1. The visitor opens the global modal launcher, selects or enters a question (1–500 chars).
2. Angular submits the validated payload to `/api/v1/chat`, carrying no credentials.
3. Express validates exact fields, enforces rate and body limits, forwards to configured FastAPI with server-only bearer and trusted peer digest.
4. FastAPI checks the proxy authentication, existing quota and prompt protections, retrieves semantic evidence, then Gemini selects permitted evidence IDs. Contact and blocked questions are handled without Gemini.
5. Express validates source indices and schema; it maps timeouts, quotas and errors safely.
6. Angular renders plain text, citations and internal contact action. Retry is explicit. Closing preserves the in-memory conversation; clearing removes it.

## Validation

Run automated verification first with the services stopped:

```powershell
& .\scripts\validate-phase7.ps1
```

The script stops on a failure. It checks branch/HEAD/main, allowed changed-file scope, private-file ignores, credential patterns and whitespace, TypeScript, Angular HTTP/component regression, Express regression and coverage, Python compilation, Ruff, pytest and coverage, both builds, and dependency vulnerability audits. npm audit exits nonzero for high/critical findings; review moderate/low findings too. Python audit failures require investigation. Never run audit fix automatically.

After starting services, execute local HTTP acceptance including one opt-in live grounded AI request (uses Gemini query embedding and selection; no corpus reingest):

```powershell
& .\scripts\validate-phase7.ps1 -LiveGemini
```

This repeats automated validation to produce a single final report, verifies Angular-to-Express through the actual local proxy, tests the deterministic contact fallback without Gemini, and makes exactly one live RAG request. No automatic retry. If provider quota is exhausted, wait before a separately approved live retry. The fallback and health checks do not use live Gemini. To run the same checks without any live Gemini request, use `-Live`. Never treat `-SkipAudits` as full acceptance.

## Manual browser acceptance (desktop and mobile widths, keyboard/reduced motion)

- [ ] Homepage brand and full-bleed portrait remain intact; profile/about are loaded dynamically.
- [ ] Work cards and category routes (software, photography, video) display the database-backed data.
- [ ] Project detail direct navigation and nonexistent IDs behave appropriately; gallery/lightbox and video fallback still function.
- [ ] Skills, professional experience, education and certifications display; navigation and resume/contact actions still work.
- [ ] DevTools Network shows one successful GET per collection in a session; revisiting routes does not duplicate requests.
- [ ] Stop backend, reload, see loading/error states; restart and retry successfully.
- [ ] Launcher opens on desktop/mobile; Escape/close restores focus; tab focus remains inside dialog. Check accessible names and 200% zoom; check reduced motion.
- [ ] Chat suggests questions, sends a request once, displays thinking, answer and source citation(s), only links to internal sections; click source and contact routes.
- [ ] Clear removes history and abandons pending client request. Close/reopen retains history. Do not intentionally burn Gemini quota for limit/timeout testing; automated mock tests cover those.
- [ ] Test AI outage by stopping only FastAPI; chatbot displays safe unavailable state. Restart all services together for a fresh shared token. Retry once ready; no raw provider error.
- [ ] Mailto opens approved local email app draft. No Resend API request.
- [ ] No unexpected browser console errors, horizontal overflow, unsafe HTML or exposed credentials.

Existing sample gallery/video paths reference local files not included in the source archive. The existing fallbacks are preserved. To mark actual media playback accepted, supply your authorized files at the corresponding paths or authorized media links via your established database content workflow in a later phase. Do not fabricate assets or copy confidential employer material. Prior Lighthouse performance and best practices improvements remain deferred.

## Handover gate

Record actual test counts, coverage, audit results, one live RAG result and manual checks. Phase 7 is not complete until the planned checks pass (or an explicitly identified content limitation is approved). Only then send the changed-file inventory and test evidence to the Git & Version Control chat for one commit, one PR into develop, and one merge. No Git writes in this integration workflow.
