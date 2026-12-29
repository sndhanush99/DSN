# Backend readiness and integration boundaries

## Local validation

Run `npm run typecheck`, `npm run test:coverage`, `npm run build`,
`npm audit`, and `npm audit --omit=dev` using Node.js 24. Coverage thresholds
are 90% for statements, branches, functions and lines; `src/server.ts` is
excluded because it is the process entry point. Separately smoke-test the
compiled server. Automated provider tests mock network calls and do not send
real email. Live provider acceptance was separately verified during Batch 3;
acceptance is not proof of inbox delivery.

## Local CORS and Swagger

For local Angular and Swagger usage, explicitly set:

```dotenv
CORS_ORIGINS=http://localhost:4200,http://localhost:3000
```

Use a comma-separated list of exact origins, without trailing slashes. Do not
use the wildcard. The local configuration intentionally authorizes only those
origins. If testing a different host or port, approve that exact origin instead.
Production should set its own specific HTTPS origins. Swagger is disabled in
production by default; if explicitly enabled, secure access appropriately.
CORS does not authenticate users or prevent direct non-browser calls.

## Deployment chat (not part of this implementation)

- Verify the Node 24 Vercel runtime and configure the Express application entry
  without starting a local listener. `createApp()` remains separate from
  `server.ts`, which is the standalone loopback listener.
- Configure environment secrets through the deployment platform, not Git.
- Keep contact disabled until an eligible production sender on a verified
  domain (or an explicitly approved alternate provider) is configured.
  Resend's onboarding sender is development-only; the code rejects it when
  contact is enabled in production.
- Review trusted proxy settings and implement distributed rate limiting across
  serverless instances before enabling a public contact endpoint. Local limits
  are intentionally in-memory; they are not a global abuse or quota guarantee.
- Review bot/abuse protection, provider free-tier quotas, operational monitoring
  and email privacy. A honeypot and IP rate limit alone cannot stop all abuse.
- No automatic retry on ambiguous upstream outcomes: a timeout can occur after
  the provider accepted a message. Do not claim delivery without evidence.
- Review production logs, CORS, security headers and Swagger access again.

## Frontend Development chat

- Continue using the current static portfolio content and contact mailto flow
  until API integration and reliable production email delivery are approved.
- Configure the API base URL through frontend configuration, never secrets.
- Consume the success response `data` field and display sanitized errors.
- Preserve existing project IDs, skill stages, timeline kinds and optional
  fields. Root-relative media paths refer to frontend-hosted assets.
- For the contact endpoint, submit name/email/message and an optional empty
  honeypot field; display only provider acceptance on HTTP 202.
- Test loading, error, unavailable-contact, rate-limit and accessibility states.
  Do not automatically retry a potentially accepted email submission or silently
  switch to mailto after an ambiguous failure.

## Database and AI chats

The asynchronous PortfolioRepository interface is the future Supabase adapter
boundary. No database migrations, credentials, admin writes or AI/RAG calls
belong to this backend implementation batch.
