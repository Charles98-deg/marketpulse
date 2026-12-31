# Deployment and live-environment checklist

This document describes how to configure and verify MarketPulse. A GitHub repository homepage value pointing to a Vercel hostname is not proof of a healthy production deployment.

## 1. Hosting

The hostname currently recorded in GitHub repository metadata is:

`https://marketpulse-rouge-ten.vercel.app`

In Vercel, confirm the project is linked to `Charles98-deg/marketpulse`, the production branch is `main`, and the deployment for the intended commit is marked **Ready**. A custom domain is optional for the first controlled beta.

Use Node.js 22. The Vercel project runtime is set to 22.x; the repository uses Next.js 15 and the committed npm lockfile. Vercel should install with `npm ci` and build with `npm run build`.

## 2. Create and migrate Supabase

A dedicated Supabase project for MarketPulse is provisioned. Do not connect production to a development or unrelated project.

Apply these SQL migrations in numeric order using the Supabase SQL Editor or the linked Supabase CLI:

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_event_time_precision.sql`
3. `supabase/migrations/0003_ai_analysis_idempotency.sql`
4. `supabase/migrations/0004_state_department_source.sql`
5. `supabase/migrations/0005_ofac_recent_actions_source.sql`
6. `supabase/migrations/0006_research_notes.sql`
7. `supabase/migrations/0007_treasury_yield_source.sql`
8. `supabase/migrations/0008_beta_feedback.sql`
9. `supabase/migrations/0009_ai_analysis_rate_limits.sql`
10. `supabase/migrations/0010_research_notes_rls_performance.sql`\n11. `supabase/migrations/0011_fred_secondary_data_fallbacks.sql`\n12. `supabase/migrations/0012_secure_ingestion_verifier.sql`\n13. `supabase/migrations/0013_exposed_schema_ingestion_verifier.sql`

The dedicated MarketPulse project is provisioned in `ap-south-1`; all thirteen migrations are applied and recorded in its migration history. Verify RLS remains enabled on all user-owned tables. Confirm RLS is enabled on user-owned tables. Migration 0008 creates the private beta-feedback table and an atomic per-user rate-limited submission function. Migration 0009 adds a database-backed per-IP AI analysis limit (4 requests/minute and 30/day); the table stores keyed hashes, not raw IP addresses.

Configure Supabase Auth:
- Site URL: the production HTTPS origin.
- Redirect URL: `https://marketpulse-rouge-ten.vercel.app/auth/callback`.
- Add only the production and required preview redirect origins.
- Configure a verified sender and production SMTP provider before inviting public users. Test confirmation and password-recovery email delivery.

## 3. Vercel Production environment

Set these values in the Vercel **Production** environment. Add them to Preview only when a preview deployment needs to connect to a separate test project.

| Variable | Required | Purpose |
|---|---:|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Browser-safe Supabase publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Not required by Vercel runtime | The protected Supabase Edge Function uses project-side service credentials for ingestion, rate limiting, analysis persistence and account deletion |
| `MARKETPULSE_INGESTION_SECRET` | Yes | Protects the source-ingestion Edge Function via a stored SHA-256 verifier |\n| `CRON_SECRET` | Yes | Same value; authorizes the daily Vercel Cron request |
| `GEMINI_API_KEY` | Yes | Server-side AI event analysis |
| `BEA_API_KEY` | Optional | Direct BEA PCE API; FRED secondary fallback works without it |
| `BLS_REGISTRATION_KEY` | Optional | Higher BLS API quota |

Use a unique, high-entropy ingestion secret. The Gemini key, ingestion secret and Cron secret must never be prefixed with `NEXT_PUBLIC_`, committed to source control or exposed in browser code. The Vercel runtime does not need a Supabase service-role key. Configure values through the Vercel project settings, then redeploy production so the new values are loaded.

## 4. GitHub Actions secrets

In the GitHub repository's Actions secrets, set:

- `MARKETPULSE_BASE_URL`: the confirmed production HTTPS origin, without a trailing slash.
- `MARKETPULSE_INGESTION_SECRET`: exactly the same value as the Vercel server environment variable.

The scheduled workflow calls `POST /api/ingest` every 15 minutes. Schedule execution is best-effort and can be delayed. The app must continue to show measured source freshness rather than promising guaranteed real-time delivery.

Run **MarketPulse ingestion** manually once. Confirm successful writes in `events`, `event_sources`, `event_revisions` and `source_health`. Run it again and verify idempotency.

## 5. Release verification

After Vercel reports the production deployment as Ready, run:

```bash
npm ci
npm run release:smoke -- https://marketpulse-rouge-ten.vercel.app
```

The smoke test verifies the homepage, readiness endpoint, source feed, BLS dataset, Treasury context, completed Legal pages and unauthenticated ingestion rejection. The same test is available as a manually triggered GitHub Actions workflow named **MarketPulse live smoke tests**. Set the `MARKETPULSE_BASE_URL` GitHub Actions secret before running it.

The readiness endpoint requires:
- Supabase auth configuration.
- A working database connection.
- The beta-feedback and AI rate-limit migrations.
- Gemini and BEA API keys.
- The ingestion secret and server-side service-role key.

It reports missing configuration without exposing secret values. It does not prove email delivery, RLS isolation or account deletion; those still require the manual tests below.

## 6. Manual acceptance tests

Use two disposable test accounts:

- Complete registration, email confirmation, sign-in, sign-out and password recovery.
- Add/remove a watchlist instrument.
- Save/unsave an event.
- Create, edit and delete a private research note.
- Submit beta feedback; verify the record exists and that a user cannot read another user's feedback.
- Verify a user cannot read or modify another user's notes or workspace data.
- Delete one disposable account and verify all of its related personal records cascade-delete.
- Confirm authenticated ingestion writes provider records and unauthenticated ingestion returns HTTP 401.
- Confirm source outages display as unavailable/partial rather than a healthy empty feed.
- Request Gemini analysis on a real published event and review evidence, uncertainty and usage limits.
- Review Vercel, Supabase and AI-provider logs after the first beta session.

## 7. Data scope and legal launch gate

The current beta uses official primary-source events, daily Treasury yield context and display-only chart embeds. It does not ingest or redistribute licensed intraday quotes. That limitation is explicit in the product. A separate commercial data licence is not required for this limited beta unless the product begins redistributing provider price data or advertising real-time quote functionality.

The Privacy and Terms pages contain operator placeholders. Before public launch, replace them with the operator's approved legal name, monitored privacy/support contact, effective date and governing jurisdiction. Have the policy and terms reviewed for the actual operator, user markets, data processing and third-party services. Do not publish the placeholders or invent identity/jurisdiction details.

## Launch gate

Do not announce the public beta until the production deployment is verified, all required environment variables and migrations are in place, source ingestion is writing successfully, legal pages contain approved details, the live smoke workflow passes, and manual authentication/RLS/account-deletion tests are complete.
