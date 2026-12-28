# Database and authentication foundation

## Current implementation

MarketPulse is prepared for Supabase using the current Next.js App Router SSR pattern:

- `lib/supabase/client.ts`: browser client using the public publishable key.
- `lib/supabase/server.ts`: request-scoped server client using request cookies.
- `lib/supabase/admin.ts`: server-only service-role client. Never import it into client components or expose its key.
- `middleware.ts`: refreshes Supabase auth claims and forwards cookie/cache headers. It safely passes through while Supabase environment values are absent.
- `app/sign-in/`: email/password sign-in and registration UI.
- `app/auth/callback/route.ts`: exchanges the email confirmation code for a session.
- `app/account/`: authenticated account page, personal watchlist editor and saved-event list.
- `app/api/watchlist` and `app/api/saved-events`: authenticated, RLS-protected personal data APIs.
- `supabase/migrations/0001_initial_schema.sql` through `0009_ai_analysis_rate_limits.sql`: schema, indexes, profile creation trigger, row-level security, private feedback and server-enforced AI rate limits.

The public research terminal does not require an account. Authentication is intended for personal features such as watchlists and saved events.

## Environment

Copy `.env.example` into a local `.env.local` and populate values from the Supabase project settings:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — server only; never prefix with `NEXT_PUBLIC_`.

Do not commit real environment files or secrets.

## Database tables

| Table | Purpose |
|---|---|
| `sources` | Provider identity and source metadata |
| `events` | Normalized event records and lifecycle |
| `event_sources` | Provenance and evidence links |
| `event_revisions` | Append-only snapshots of distinct source revisions |
| `economic_series_observations` | Append-only macro observations and revisions |
| `market_snapshots` | Timestamped instrument quotes and delay metadata |
| `ai_analyses` | Versioned analysis with evidence references |
| `source_health` | Append-only provider health checks |
| `beta_feedback` | Private user feedback with atomic per-user submission limits |
| `api_rate_limits` | Short-lived keyed hashes for public AI endpoint rate limits |
| `user_profiles` | Per-user preferences |
| `watchlists` / `watchlist_instruments` | Personal instrument lists |
| `saved_events` | Per-user saved event references |

## Security model

- Anonymous and authenticated users can read public market evidence.
- Browser clients cannot write provider data, events, economic observations, market snapshots, source health or AI analyses.
- Trusted ingestion writes through server-side service-role access, which bypasses RLS. Keep that key in server environment variables only.
- Users can read and mutate only their own profile, watchlists, watchlist instruments and saved events.
- AI analysis rows are readable when public or owned by the authenticated user.
- The initial migration does not create a public write policy for any ingestion-owned table.
- Migration 0008 exposes feedback submission only through a signed-in, atomic rate-limited RPC; feedback is not readable by browser roles.
- Migration 0009 stores keyed hashes of requester IPs and exposes its atomic AI rate-limit function only to `service_role`.

## Apply the migration

Once a Supabase project is connected and the Supabase CLI is available:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

The project ref and credentials are intentionally not stored in this repository. Review the SQL in a disposable development project before applying it to production.

## Important boundary

The migration and SSR clients are committed, but no Supabase project has been linked from this repository. A protected `POST /api/ingest` endpoint and a 15-minute GitHub Actions workflow are also prepared to store events after the project and deployment secrets are connected. Therefore database execution, auth email delivery, RLS integration tests and user sign-in cannot be verified yet. These are configuration/integration checks, not reasons to put secrets in source control.

## Scheduled ingestion

`POST /api/ingest` assembles BLS calendar and Federal Reserve RSS records, then persists the current normalized event state, provenance links, distinct source revisions and source-health checks.

The endpoint requires `Authorization: Bearer <MARKETPULSE_INGESTION_SECRET>`. It uses constant-time secret comparison and returns no-store responses. It does not accept a caller-supplied event payload; source data is fetched server-side from the configured official providers.

`.github/workflows/ingestion.yml` is prepared to call this endpoint every 15 minutes and can also be run manually. After deployment, configure these GitHub Actions repository secrets:

- `MARKETPULSE_BASE_URL`: the deployed HTTPS origin, without a trailing slash.
- `MARKETPULSE_INGESTION_SECRET`: the same strong random value configured as a server-side deployment environment variable.

The Supabase service-role key is also required by the deployment. Until the deployment URL, ingestion secret and Supabase project credentials are configured, the workflow safely skips and no database writes occur.
