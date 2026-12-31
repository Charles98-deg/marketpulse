# MarketPulse — Public Beta Go-Live Checklist

**Repository:** https://github.com/Charles98-deg/marketpulse  
**Vercel hostname recorded in GitHub repository metadata:** https://marketpulse-rouge-ten.vercel.app  
**Current verified code state:** CI runs on every push to `main`. The earlier release commit `2cf474992a7fa6e7d6f297779117add45af7bcb9` passed; commits after it, including the SQL delimiter and RLS fixes, still need a fresh CI pass.  
**Important:** A repository homepage URL is not proof that a current Vercel deployment is healthy. Run the release smoke workflow after the domain and environment are configured.

## 1. Application and release engineering

- [x] Core event-intelligence application, source adapters, event details, source provenance, watchlist, saved events, private notes, account deletion and beta feedback are in the repository.
- [x] Database migrations are versioned through `0013_exposed_schema_ingestion_verifier.sql`.
- [x] CI includes dependency audit, type-check, lint, tests and production build.
- [x] CI uses `npm ci` against the committed lockfile.
- [x] Baseline security response headers are configured.
- [x] A production readiness endpoint reports database, auth, feedback-schema, AI rate-limit schema, AI, BEA and ingestion configuration without exposing secret values.
- [x] Public AI analysis has atomic per-IP limits of 4 requests per minute and 30 per day; only keyed hashes are stored.
- [x] A repeatable production smoke-test script and manual GitHub Actions workflow are provided.
- [x] CI passed on commit `c44c38284d287d4ad3ad6958def86e626484deba` (run `52305639223`): dependency audit, TypeScript check, lint, tests, release-script syntax and production build.
- [ ] Run the live smoke tests against the production URL after all provider secrets are configured.

## 2. Hosting and domain

- [ ] Confirm the Vercel project is connected to `Charles98-deg/marketpulse` and the production branch is `main`.
- [ ] Confirm the production deployment for the final commit is Ready, not just a preview deployment.
- [ ] Confirm the hostname `marketpulse-rouge-ten.vercel.app` resolves to the intended project and loads over HTTPS. A custom domain is optional for the first beta.
- [x] Confirm Vercel Node.js runtime is set to 22.x.
- [ ] Add `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` (direct `BEA_API_KEY` is optional; FRED fallback is implemented) to Vercel Production, then redeploy. Supabase URL, publishable key and encrypted ingestion secret are already set.

Vercel administration is connected. Verified project `marketpulse` is linked to `Charles98-deg/marketpulse`; Node.js runtime is set to 22.x. Supabase URL, publishable key, encrypted ingestion secret and matching Cron secret are configured. The protected Supabase ingestion Edge Function is deployed; direct BEA access is optional because FRED fallback is implemented. Only the Gemini API key remains to be added for AI analysis; user workspace, feedback, analysis persistence, ingestion and account deletion use RLS or the protected Supabase Edge Function.

## 3. Supabase project, database and authentication

A dedicated Supabase project `MarketPulse` (`rnwgimkezypzizfvvfhl`) has been created in `ap-south-1`. All thirteen migrations below are applied and recorded in Supabase migration history:

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_event_time_precision.sql`
3. `supabase/migrations/0003_ai_analysis_idempotency.sql`
4. `supabase/migrations/0004_state_department_source.sql`
5. `supabase/migrations/0005_ofac_recent_actions_source.sql`
6. `supabase/migrations/0006_research_notes.sql`
7. `supabase/migrations/0007_treasury_yield_source.sql`
8. `supabase/migrations/0008_beta_feedback.sql`
9. `supabase/migrations/0009_ai_analysis_rate_limits.sql`  
10. `supabase/migrations/0010_research_notes_rls_performance.sql`  
11. `supabase/migrations/0011_fred_secondary_data_fallbacks.sql`  
12. `supabase/migrations/0012_secure_ingestion_verifier.sql`  
13. `supabase/migrations/0013_exposed_schema_ingestion_verifier.sql`

Use the Supabase SQL Editor or the Supabase CLI after linking the intended project. Review the SQL against the target project before applying it. Do not apply production migrations to an unrelated project.

Then:
- [x] Confirm all thirteen migrations completed successfully and are recorded in migration history.
- [x] Confirm RLS is enabled on all 15 public tables.
- [ ] Confirm RLS is enabled on all user-owned tables.
- [ ] Set the Supabase Site URL to the production URL.
- [ ] Add the production auth callback URL: `https://marketpulse-rouge-ten.vercel.app/auth/callback`.
- [ ] Add only the required redirect URLs; avoid broad wildcard redirects.
- [ ] Configure email delivery with a verified sender and production SMTP provider before inviting public users.
- [ ] Test email confirmation, sign-in, sign-out and password recovery.
- [ ] Test watchlist, saved-event and private-note ownership with two separate test accounts.
- [ ] Delete a disposable test account and verify its personal records and feedback are cascade-deleted.

The project is connected and migrations are applied. Supabase Auth Site URL/redirects and SMTP delivery still require dashboard configuration and end-to-end testing.

## 4. Production environment variables

Set these in Vercel **Production** (and Preview only when testing preview deployments):

| Variable | Required for full beta | Notes |
|---|---:|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Public/browser key only |
| `SUPABASE_SERVICE_ROLE_KEY` | Not required by Vercel runtime | Edge Function uses project-side service credentials; do not add this key to Vercel for normal operation |
| `MARKETPULSE_INGESTION_SECRET` | Yes | Strong random secret protecting source ingestion |\n| `CRON_SECRET` | Yes | Same secret, used by Vercel Cron to invoke `/api/ingest` |
| `GEMINI_API_KEY` | Yes | Server-side AI event analysis |
| `BEA_API_KEY` | Optional | Direct BEA PCE API; FRED secondary fallback works without it |
| `BLS_REGISTRATION_KEY` | Optional | Higher BLS API quota |

Use unique production secrets. Do not put secrets in GitHub source, commit messages, issue comments or client-side variables. Do not send them in chat.

## 5. GitHub Actions ingestion

Configure repository Actions secrets:
- [ ] `MARKETPULSE_BASE_URL` = `https://marketpulse-rouge-ten.vercel.app` (or the confirmed production URL).
- [ ] `MARKETPULSE_INGESTION_SECRET` = the same value as the encrypted Vercel variable. Copy it directly from Vercel into GitHub Actions Secrets; do not send it in chat.

Then:
- [ ] Run **MarketPulse ingestion** manually once and confirm it completes.
- [ ] Check the Supabase `events`, `event_sources`, `event_revisions` and `source_health` tables contain expected rows.
- [ ] Confirm repeat runs are idempotent and update source-health timestamps.
- [ ] Confirm the scheduled 15-minute workflow continues to succeed. GitHub schedule execution is best-effort, not a guaranteed real-time feed.

## 6. Third-party data and AI

- [x] The product distinguishes official publisher facts from interpretation and uncertainty.
- [x] Intraday widgets are presentation-only; they are not treated as licensed programmatic price evidence.
- [x] Daily Treasury yield context is labelled as daily macro context, not intraday quotes.
- [ ] Confirm the BEA key works and the PCE series endpoint returns current observations.
- [ ] Confirm Gemini requests succeed, rate limits (4/minute and 30/day per IP) return HTTP 429 when exceeded, and the model's analysis is reviewed against real events.
- [ ] Keep the current market-data licensing limitation visible. A licensed intraday feed is **not required** for the limited beta as currently scoped, provided the app does not claim to show programmatic live quotes or verified intraday market reaction. It becomes a blocker before selling or redistributing such data.

## 7. Legal and public-facing information

The Privacy and Terms pages still contain explicit operator placeholders. They must not be published with placeholders.

The operator must provide and approve:
- [ ] Exact operator/legal entity name.
- [ ] Public privacy/support contact email.
- [ ] Effective date.
- [ ] Governing jurisdiction.
- [ ] A legal review of the privacy, data-processing, AI, third-party data and liability terms for the actual operator and target markets.

These are founder/legal decisions and cannot be inferred or invented by the developer. Do not use someone else's identity or an unmonitored email address.

## 8. Manual launch acceptance

After configuration and deployment:
- [ ] Open the production homepage on mobile and desktop.
- [ ] Complete a new account registration and email confirmation.
- [ ] Sign in, add/remove a watchlist instrument, save/unsave an event and create/edit/delete a private note.
- [ ] Submit beta feedback and verify the record is present in the private Supabase table.
- [ ] Confirm one user cannot read another user's notes, watchlist or feedback.
- [ ] Verify account deletion on a disposable account.
- [ ] Confirm unauthenticated ingestion is rejected and authenticated ingestion writes records.
- [ ] Confirm source outages are displayed as partial/unavailable, not healthy empty data.
- [ ] Confirm AI analysis is available, rate/usage monitored at the provider, and never presented as a verified fact or trading instruction.
- [ ] Run the GitHub **MarketPulse live smoke tests** workflow.
- [ ] Review Vercel logs, Supabase logs and provider usage after the first live test.

## Final launch decision

MarketPulse is ready for a controlled public beta only after all unchecked provider, legal and live-acceptance items above are complete. The repository and CI can be prepared here; creating/authorising external accounts, applying migrations to the founder's database, setting private provider credentials, filling legal identity fields and accepting provider terms require the account owner.
