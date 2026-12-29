# Contact API and Resend development testing

`POST /api/v1/contact` accepts JSON with the same fields as the reviewed Angular
contact form: `name` (1–100 characters), `email` (valid, up to 254 characters),
`message` (1–1500 characters). The optional `website` honeypot must be empty.
No query parameters or unknown fields are accepted. The server controls the
recipient, sender and subject; email content is plain text. The visitor address
is used only as Reply-To and in the message text.

Example request (a real provider submission only if deliberately enabled):

```json
{"name":"Local test","email":"visitor@example.com","message":"DSN contact smoke test"}
```

Example accepted response (illustrative identifiers, not a delivery report):

```json
{"success":true,"data":{"status":"accepted","messageId":"provider-id"},"requestId":"server-generated-uuid"}
```

HTTP 202 means Resend returned a successful response with an email ID; delivery
into the recipient's inbox is not guaranteed. HTTP 503 indicates disabled contact
or temporary provider unavailability. Other errors use the shared API envelope.
A network timeout may leave the outcome uncertain; do not retry automatically.
The preceding global JSON size limit and rate limiter still apply. The contact
endpoint also limits requests to 5 per 15 minutes per IP by default and rejects
nonempty honeypots. The development-only in-memory limits are not shared across
serverless instances; a distributed store and abuse review are deployment tasks.
CORS restricts browser access but is not authentication or bot protection.

## Local setup without a domain

1. Create a free Resend account using your authorized personal email address.
2. Create an API key with sending permission. Never share it in chat or Git.
3. Copy `.env.example` to `.env` if there is no local `.env` already. Preserve any
   existing settings and edit only the local file. Configure the following:

```dotenv
CONTACT_ENABLED=true
CONTACT_PROVIDER=resend
CONTACT_FROM_EMAIL=onboarding@resend.dev
CONTACT_TO_EMAIL=YOUR_RESEND_ACCOUNT_EMAIL
CONTACT_API_KEY=YOUR_ACTUAL_KEY
```

4. Confirm `.env` is ignored (`git check-ignore .env` from backend), start the
   backend and submit a single test enquiry via a local HTTP client or Swagger.
5. Confirm HTTP 202, the provider ID, and the matching Resend dashboard record;
   inbox receipt is a separate observation. If there is an error, do not share
   keys, email addresses or provider response bodies. Disable CONTACT_ENABLED
   after the local test if delivery is not needed.

The onboarding sender is for testing and is restricted to the registered account
email. Production configuration rejects senders on resend.dev. For production,
verify an authorized domain or approve a different provider. Do not purchase
anything or enable paid overages as part of this batch. Keep Angular mailto until
reliable public delivery is configured and verified in the frontend/deployment
workstreams. The backend is not connected to Supabase or the AI service yet.

## Swagger

Swagger and OpenAPI JSON are available at `/api-docs/` and
`/api-docs/openapi.json`. They are enabled in development and test by default,
disabled in production unless `SWAGGER_ENABLED=true` is explicitly set. OpenAPI
uses the validated Zod schemas, documents all nine functional routes, and uses a
relative server URL. Swagger assets are served locally; no external schema
validator is enabled. Interactive POST may send a real email when contact is
explicitly enabled; automated tests use mocked providers, not live emails.
