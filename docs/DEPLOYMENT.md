# Deployment and Live-Environment Checklist

This document records the deployment configuration. It does not mean the application has already been deployed or that provider credentials are configured.

## 1. Create the Supabase project

1. Create a Supabase project in the intended production region.
2. Copy the project URL, publishable key and service-role key.
3. Apply migrations in numerical order:
   - \`0001_initial_schema.sql\`
   - \`0002_event_time_precision.sql\`
   - \`0003_ai_analysis_idempotency.sql\`
   - \`0004_state_department_source.sql\`
   - \`0005_ofac_recent_actions_source.sql\`
   - \`0006_research_notes.sql\`
   - \`0007_treasury_yield_source.sql\`
   - \`0008_beta_feedback.sql\`
4. Enable email/password authentication.
5. Add the production site URL and sign-in callback URLs to Supabase Auth URL configuration.
6. Confirm RLS is enabled on user-owned tables.

## 2. Configure Vercel

Import \`Charles98-deg/marketpulse\` into Vercel using the Next.js preset and repository root.

Set these environment variables:

| Variable | Required | Purpose |
|---|---|---|
| \`NEXT_PUBLIC_SUPABASE_URL\` | Yes | Supabase project URL |
| \`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY\` | Yes | Browser-safe Supabase key |
| \`SUPABASE_SERVICE_ROLE_KEY\` | Yes | Server-only ingestion and public analysis persistence |
| \`MARKETPULSE_INGESTION_SECRET\` | Yes | Protects the ingestion endpoint |
| \`BEA_API_KEY\` | Yes for BEA API series | BEA Personal Income and Outlays series |
| \`GEMINI_API_KEY\` | Yes for AI analysis | Server-side event interpretation |
| \`BLS_REGISTRATION_KEY\` | Optional | Higher BLS API quota |

Never prefix service-role, ingestion or AI secrets with \`NEXT_PUBLIC_\`.

Deploy a preview first and verify the build before promoting to production.

## 3. Configure scheduled ingestion

In the GitHub repository, add Actions secrets:

- \`MARKETPULSE_BASE_URL\` — the production Vercel origin, without a trailing slash.
- \`MARKETPULSE_INGESTION_SECRET\` — exactly the same secret configured in Vercel.

The scheduled workflow calls \`POST /api/ingest\` every 15 minutes. GitHub Actions schedule timing is best-effort and may be delayed. The UI must continue to show actual source check times and must not promise guaranteed real-time delivery.

## 4. Live smoke tests

After deployment, verify:

- \`/\` loads at desktop and mobile widths.
- \`/api/events\` returns source-attributed events and source health.
- \`/api/economic-data\` returns dated BLS observations.
- \`/api/market-context\` returns dated daily Treasury yields, or an explicit unavailable state.
- \`/api/ingest\` rejects requests without the ingestion secret and accepts an authorised request.
- Sign-up, sign-in and sign-out work.
- A signed-in user can add and remove a watchlist symbol.
- A signed-in user can save and unsave an event.
- A signed-in user can create, update and delete a private research note.
- A signed-in user can permanently delete their account; verify associated watchlists, saved events, private notes and beta feedback are cascade-deleted.
- A signed-in user can submit beta feedback and the record appears in the private `beta_feedback` table.
- Gemini analysis works when configured, respects verification limits, and clearly reports whether it was persisted.
- Headline-only OFAC records do not expose the AI analysis action.
- The GitHub scheduled ingestion workflow completes successfully.
- Source failures appear as unavailable or partial, not as an empty healthy feed.

## 5. Beta launch gate

Do not announce a public beta until the live smoke tests pass, database migrations are confirmed, secret handling is reviewed, the data-delay limitations are visible to users, and the operator identity, privacy contact, effective date and governing jurisdiction placeholders in the Privacy and Terms pages have been completed and legally reviewed.
