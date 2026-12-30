# Phase 9 — Deployment & CI/CD (release candidate)

Baseline HEAD/develop: b6ca3f65a5b40cf16bb59144d92c9a0d6442c9d3
Protected main before Git integration: 3f26c80b718943a85b46091bfb9f67634388c279.

## Architecture and free-tier decisions

Two unlinked Vercel projects per environment (four projects across protected preview and production).
The web release serves the Angular production build from Vercel CDN public/ and a native Express
function from index.js. The same-origin /api/v1 contract and local dev proxy are unchanged.
The separate native FastAPI project is private using All Deployments Vercel Authentication
and an independent application bearer token. Web calls its exact immutable deployment URL.
Do not configure the AI bypass on the browser, in query parameters, or in logs.
Contact remains mailto. Docs disabled. Supabase uses only a publishable key, never service role.
Select the closest supported Vercel function region to the actual Supabase project in the dashboard;
no arbitrary DB region assumption is made in configuration.

Node 24 LTS (>=24.15 for Angular 22); Python 3.14. npm ci uses existing locks. The Python lock
from Windows cannot prove Linux wheel resolution; generate ai-service/requirements-linux.lock using
the exact existing constraints, review it, commit it via Git chat and test on Linux. Staging refuses
missing lock, unpinned dependencies, missing asset directories or oversized assets. Vercel only
deploys the staged build roots, not the entire monorepo or local credentials.

Hobby: personal/noncommercial showcase only; not unlimited usage. Verify actual account limits and
spend restrictions before release. Free Supabase may pause with insufficient activity. GitHub Free
private repository does not provide the same required-reviewer environment protections as paid
plans; owner-only explicit dispatch, branch guard, separate stage secrets, read-only Actions token
and project protection preflight are defense in depth, not an independent reviewer. Do not turn on
billing/paid usage. Official reference links:
- https://vercel.com/docs/plans/hobby
- https://vercel.com/docs/frameworks/backend/express
- https://vercel.com/docs/frameworks/backend/fastapi
- https://vercel.com/docs/functions/limitations
- https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
- https://vercel.com/docs/functions/runtimes/python
- https://vercel.com/docs/deployment-protection
- https://vercel.com/docs/cli/deploy
- https://aistudio.google.com/docs/terms
- https://aistudio.google.com/docs/rate-limits

Gemini Free terms restrict geography and age, and submitted content may improve products.
Public DOT uses deterministic structured verified records only (SEMANTIC_MODE=disabled).
No Gemini key is required in this mode. Protected preview may only enable semantic generation
after separate explicit owner approval, current model limits and access/privacy review; it is not a
public paid upgrade workaround. Application quota caps are intentionally conservative, not provider
quota promises: web 120 RPM / 5000 rolling 24h global, 60/600 peer; chat 10/200 global and
4/30 peer; generation 2/10 and embedding 5/20 global. Input byte caps and provider limits also
apply. On 429, retry-after and sanitized layer logs distinguish ledger vs provider when possible.

## Location and installation

Run scripts/validate-phase9.ps1 in the real Windows checkout after applying the guarded update.
Use Node 24, Python 3.14 and free uv; if uv is absent or resolution fails, stop and resolve the
dependency blocker, do not silently relax the pinned versions. The validator will make the Linux lock
only when absent. Use CI to prove fresh Linux installation, static build, Python tests and concurrent
quota reservations. Do not count previous Phase 8 tests as Phase 9 tests. npm audit/pip-audit must
be investigated; no blanket ignoring advisories. Run uv version, node -v and Python --version
and retain outputs. Local media assets must exist, as the uploaded review ZIP excluded them.

## Security review and database gate (no migration was applied)

1. Run local history scan in validator. Review all four previously omitted test files locally:
   test_config.py, test_phase6_rag.py, test_phase7_intelligence.py, portfolio-supabase.test.ts.
   A credential pattern is only a candidate; verify synthetic fixtures individually, never blanket allow-list.
2. Review all public media and metadata, source portfolio descriptions and approved public database/RAG
   corpus. Employer name references in experience files require public-use review; no employee-only docs,
   internal screenshots, private architecture, confidential records or credentials may be exposed. Scan
   built browser assets; verify only public contact details, public social URLs, no runtime secrets.
3. Use scripts/verify-production-rls.sql in the Supabase SQL Editor. It reads grants, RLS, policies,
   active corpus counts and stale skill stages. Anon/authenticated write grants must be absent.
   After explicitly approving zero-row privilege probes, run scripts/verify-write-rejection.sql.
   No write to existing data is needed. Review real public rows and corpus separately.
4. The additive migration supabase/migrations/20261230120000_deployment_quota.sql is prepared,
   **not applied**. After CI PostgreSQL tests and owner approval, apply it via the existing
   Supabase migration workflow. Do not change any existing portfolio rows or vectors.
5. Generate distinct 32-byte random tokens as 64 lowercase hex characters for each web and AI
   deployment scope/environment. Calculate SHA-256 of each token's UTF-8 hex representation
   (not the underlying bytes). Owner provisions only digests in SQL Editor:
   INSERT INTO dsn_private.deployment_quota_keys(scope,digest) VALUES
     ('web','<64-character SHA-256 digest>'), ('ai','<64-character SHA-256 digest>');
   Use separate keys for preview/prod; never commit plaintext or share them in chat. Put each plaintext
   in its matching Vercel project's QUOTA_TOKEN secret. Scope is enforced by the SECURITY DEFINER RPC;
   private tables have RLS and no public grants. Quota rows contain only kind, hashed peer, time, size.
   Keep preview/prod quotas shared if they use the same DB/provider project; separate projects must not
   bypass provider quotas. Revoke retired digests only after old candidates stop receiving traffic.
6. Verify read-only Supabase URL and publishable key only. Direct public Supabase reads are an existing
   RLS policy and do not pass through application quota; review that separate public-read abuse risk.
7. Learning stage: FastAPI, Gemini, LangChain, RAG, PostgreSQL, Supabase, pgvector, Pytest were used.
   Vercel and Actions are not yet accepted as deployed. Correct static mirrors, live skills and approved
   corpus consistently only after specific owner approval. Since database and embedding changes are out
   of scope without approval, stale-stage issue remains a release blocker or explicit acceptable debt.
   Do not claim expertise merely from use. Existing knowledge reconciliation omits stale fields.

## Vercel account setup (only after approval to prepare protected releases)

Create existing empty/unlinked projects for preview web, preview AI, production web, production AI.
Use personal Hobby account, no Git integration or automatic aliasing workflow. Verify **All Deployments**
Vercel Authentication on all four *before any deployment*. First deployment may be classified as production
even with --target=preview. All Deployments applies to both production domains and preview URLs; no public
exceptions or shareable links. Create an automation bypass secret for each project, keep it private. Verify
that plan still has enough included usage and CLI version; CLI must support --project, --target, --skip-domain.

For each project's target Vercel environments (including protected first production deployment):
web: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, QUOTA_TOKEN (web), AI_PROXY_TOKEN, AI_VERCEL_BYPASS
(the corresponding AI project's bypass), AI_TIMEOUT_MS=90000, optional CORS_ORIGINS exact approved HTTPS
web domain (generated candidate origin is added automatically). AI_SERVICE_URL is injected as immutable
candidate URL by deployment script; no public AI URL in browser build.
AI: APP_ENV=production, SEMANTIC_MODE=disabled, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY,
QUOTA_TOKEN (AI), AI_PROXY_TOKEN (same as corresponding web; random strong URL-safe token).
DSN_STAGE=preview for preview project, production for production. No GEMINI_API_KEY in deterministic mode.
Never commit actual project variables; no env-file uploads. Separate secrets per preview/prod.

GitHub repository variables: VERCEL_TEAM_ID, VERCEL_SCOPE, VERCEL_CLI_VERSION (reviewed exact release),
VERCEL_PREVIEW_WEB_PROJECT_ID, VERCEL_PREVIEW_AI_PROJECT_ID, VERCEL_PROD_WEB_PROJECT_ID,
VERCEL_PROD_AI_PROJECT_ID. GitHub secrets: VERCEL_PREVIEW_TOKEN, VERCEL_PROD_TOKEN,
VERCEL_PREVIEW_WEB_BYPASS, VERCEL_PREVIEW_AI_BYPASS, VERCEL_PROD_WEB_BYPASS, VERCEL_PROD_AI_BYPASS.
Use least-scope tokens, prefer separate accounts/projects as allowed under plan; never pass secrets to PR jobs.
Do not add secrets until repository confidentiality is cleared.

## CI and protected deployment

CI on feature/develop/main pushes and PRs to develop/main uses SHA-pinned first-party actions.
Ensure GitHub usage budget stops at free included allowance. CI tests PostgreSQL on disposable runner
database, never on real Supabase. SQL migration verification must pass before using this design.

Protected workflow is workflow_dispatch only. It is callable once workflow exists on GitHub default branch;
until then authorized local release is possible from integrated develop or main using
scripts/deploy-protected.ps1 on PowerShell 7, with same env variables (DSN_TARGET,
DSN_DEPLOY_CONFIRMATION, DSN_WEB_PROJECT_ID, DSN_AI_PROJECT_ID, DSN_WEB_BYPASS, DSN_AI_BYPASS,
VERCEL_TOKEN, VERCEL_TEAM_ID, VERCEL_SCOPE, VERCEL_CLI_VERSION). No production deployment in this chat.
Owner types APPROVE PROTECTED CANDIDATE only after security checks. Preview requires develop;
production-candidate requires main after separately authorized Git integration. Actual release script
checks All Deployments protection and unlinked projects via Vercel API. Deploys AI first, then web using
immutable AI URL. Smoke checks liveness, readiness and deterministic greeting. Production candidate uses
--prod --skip-domain (no public promotion). Never use --temporary or auto-publish.

## Protected acceptance and semantic verification

Run scripts/smoke-protected.ps1 against exact two immutable URLs with bypass secrets already in
environment. Verify Vercel no unauthenticated access to candidate and direct backend, CORS denied, docs
disabled, API unknown route remains JSON 404, all Angular deep-link routes refresh correctly. In browser
verify software/photo/video detail pages with real IDs, navigation/keyboard/IME, back/forward,
all asset requests valid content types and no 404s; contact mailto remains intact; DOT greetings, public
category/skill queries, citations, privacy, quota responses and network failure. Verify Chrome, Edge,
Firefox and Safari/WebKit, mobile/desktop viewport, reduced motion. Retain matrix, no claim of a
browser tested if unavailable. Measure Lighthouse on protected candidate through authorized browser;
repeat deployed-site measurements after public approval, compare local baseline; record LCP/CLS.

For a separate owner-approved semantic preview: ensure preview project still All Deployments, actual
VERCEL_ENV=preview (not first protected deployment's production environment), DSN_STAGE=preview,
SEMANTIC_MODE=approved_preview, verified free model and actual quota, consenting eligible adult owner
only, reviewed approved public corpus and no private input. Configure Gemini key only in this preview,
use one semantic question from existing test evidence (not a deterministic greeting/skills overview).
Verify AI runtime logs AI_SEMANTIC_EMBEDDING_OK and AI_SEMANTIC_SELECTION_OK, API returned valid
cited answer and same approved evidence. Query aggregate private quota event counts before/after without
dumping peer hashes. Restore disabled mode, revoke preview key when finished. If response 429, determine
provider vs ledger from sanitized logs, don't hammer retry or rotate keys to evade quota.
The mock semantic test is not a live Gemini integration result.

## Public launch and rollback

Only after explicit production approval, Git integration, actual green CI, RLS/credential/content/asset
and audit review, provider restriction plan, accepted technical debt, and protected candidate acceptance:
owner may manually promote the exact production web candidate. Verify deployment SHA and AI origin.
Keep AI project protected forever. Change only web production protection to Standard Protection once
explicitly approving public availability; do not expose preview URLs. Use Vercel dashboard or CLI
promote only after verifying the exact candidate (not a moving latest reference). Confirm actual public
domain and HTTPS, test unauthenticated public web (not AI), verify no unintended routes.
Do not promote an unverified deployment automatically. Rollback via Vercel dashboard to a known prior
working deployment/candidate, validating matching immutable AI URL and retained environment secrets.
Do not roll back/drop quota tables or mutate corpus as part of Vercel rollback. If no healthy previous
deployment, restore All Deployments protection and investigate. Record known-good URLs and SHA privately;
Hobby retention is limited. Monitor runtime logs and account usage regularly. Health is liveness;
actual /api/v1/profile and DOT greeting readiness depend on real Supabase and shared quota availability.
Do not claim 100% until Git integration, public deployment approval, and deployed-site acceptance.

## Evidence and limitations from source review

Source bundle: 265 tracked files plus preflight; original asset tree and four credential candidate tests
were excluded. No repository metadata, database connection, current live user quotas or Vercel account
were supplied. Preflight showed clean matching feature/develop remote and protected main. Node syntax
and Python compilation/host smoke can be checked here; required Node/Python packages and Python 3.14
are unavailable in this workspace. Full local regression, Linux builds, DB SQL and Vercel native
routing/build behavior remain unverified and are explicit gates. Production web is deterministic DOT
by default, a deliberate functional limitation due to unpaid Gemini terms.
