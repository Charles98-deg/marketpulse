# System architecture

## Initial shape

Start as a modular Next.js application. Avoid splitting into independently deployed microservices until scale or operational constraints justify it.

- `app/`: user-facing routes and server endpoints.
- `components/`: reusable interface components.
- `lib/`: domain types, source adapters, validation and shared utilities.
- `components/`: source-aware dashboard panels and event workflows.
- `database/migrations/`: versioned database schema (planned).
- `docs/`: product, source and engineering contracts.

## Data flow

1. Source adapters poll or receive permitted source updates. The active primary-source adapters are the BLS Public Data API, BLS iCalendar release schedule and Federal Reserve monetary-policy RSS.
2. Normalisation validates publisher identity, canonical URL, event time and publication time.
3. Deduplication links syndicated copies to a common event without treating them as independent corroboration.
4. Persist the original source record and ingestion timestamp.
5. Enrich scheduled releases with actual, forecast, previous and revision data when attributable.
6. Queue AI analysis separately from ingestion.
7. Render raw event evidence even when the AI provider is unavailable.
8. The unified `GET /api/events` endpoint combines BLS scheduled releases, published BLS CPI/employment reports, BEA Personal Income and Outlays releases, FOMC meeting dates, State Department statements, OFAC sanctions headlines and Federal Reserve announcements, preserving source-specific timestamps and partial-source failure states.
9. A secret-protected `POST /api/ingest` endpoint fetches the same providers server-side and persists normalized events, provenance, append-only source revisions and source-health checks. On-demand Gemini analysis is limited to published official announcements and is cached for six hours.
10. A GitHub Actions schedule is prepared to call ingestion every 15 minutes after deployment secrets are configured.
11. Add market snapshots only when a provider, instrument mapping, timestamp and delay characteristics are documented.

## Planned persistence entities

- `sources`: publisher/provider identity, terms, adapter and health state.
- `events`: append-only event identity and lifecycle.
- `event_sources`: source evidence associated with an event.
- `economic_releases`: release values, units, forecast provenance and revisions.
- `market_snapshots`: instrument, value, provider and observation timestamp.
- `ai_analyses`: versioned model output and input evidence references.
- `source_health`: checks, latency and failure history.
- `alerts`: user notification preferences and delivery records.

## Security

- Keep provider secrets server-side.
- Validate all external payloads.
- Rate-limit public ingestion endpoints.
- Use least-privilege database policies.
- Never trust model output as source evidence.
- Record model/provider and evidence references for generated analysis.

## Reliability

Ingestion must not depend on AI availability. Retries must be bounded and idempotent. Preserve raw source evidence and errors. Record both source publication time and MarketPulse receipt time. Never infer real-time status from a successful request alone.
