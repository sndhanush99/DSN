# Portfolio API (v1)

Base path: `/api/v1`. All endpoints are read-only GET requests and return the
existing `{ success: true, data, requestId }` envelope on success.

| Route | Data |
| --- | --- |
| `/profile` | Public profile object (name, headline, roles, tagline, about, images) |
| `/projects` | Array of the four existing PortfolioProject objects |
| `/projects/:slug` | One project; slug is the existing Angular project `id` |
| `/skills` | Array of TechnologyCategory objects, including the unchanged technology stages |
| `/experience` | Array of TimelineEntry objects of kind `professional` |
| `/education` | Array of TimelineEntry objects of kind `education` |
| `/certifications` | Array of TimelineEntry objects of kind `certification` |

Each returns HTTP 200. Invalid slugs or unexpected query parameters return HTTP
400. A valid but missing project slug returns HTTP 404 with `PROJECT_NOT_FOUND`.
The shared CORS, rate limiter, request ID, response validation and error envelopes
remain in effect.

## Frontend coordination

The project, skill and timeline field names match the reviewed Angular models.
Use the response's `data` field; do not replace the existing frontend content
until the frontend integration has been implemented and validated in its own chat.
The project groups and frontend filtering helpers remain frontend presentation logic.
Use a configured API base URL; do not hardcode production hostnames. Preserve
root-relative `/assets/...` paths as frontend assets, not backend-hosted files.
The Angular skill stage labels describe exposure, not proficiency. Sample media
and academic project descriptions remain marked as such; no claims were upgraded.

## Data source boundary

The backend owns a typed, validated snapshot of the reviewed public frontend
content. It is not a runtime import from Angular. The snapshot intentionally retains
the currently approved project statuses and descriptions, even when those are due
for a later portfolio content update. Until frontend integration, review changes
in both copies to avoid content drift. Future database work can supply a new async
PortfolioRepository implementation. No database connection or admin write routes
are part of this batch.
