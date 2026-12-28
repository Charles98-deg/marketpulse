# MarketPulse

**Event intelligence for active traders.**

MarketPulse is a browser-based market intelligence terminal focused initially on NAS100, US30, US500 and XAUUSD. It brings scheduled macroeconomic events, verified source context and instrument-aware analysis into one chronological workspace.

## Product principles

- Separate confirmed facts from interpretation, scenarios and hypotheses.
- Preserve source provenance and distinguish publisher time from ingestion time.
- Make freshness and source health visible; never label a feed live without measuring its latency.
- Keep raw event ingestion independent of AI availability.
- Treat market response as evidence to observe, not a guaranteed prediction.
- Do not issue automated trading instructions or promise outcomes.

## Initial scope

The first milestone is a functional event-intelligence workspace with:
- A searchable, filterable event stream with selectable event records.
- Source and freshness indicators.
- An event detail panel separating recorded facts, interpretation and uncertainty.
- A four-instrument watchlist.
- A clearly labelled media and market-context area.

The primary-source layer combines:
- BLS upcoming release calendar and official CPI and Employment Situation Atom feeds.
- BEA Personal Income and Outlays RSS releases, plus a headline/core PCE price-index API adapter (BEA API key required for the price-index series).
- Federal Reserve monetary-policy announcements and the official FOMC meeting calendar. Future meeting dates are labelled tentative and date-only where the publisher supplies no time.
- U.S. State Department press releases. Publication is verified; underlying claims are not automatically treated as independently corroborated.
- OFAC Recent Actions headlines. OFAC retired its RSS feed, so MarketPulse reads the public official index. The index supplies headline/date only; when requested, MarketPulse retrieves the official notice context on demand and excludes individual SDN personal identifiers from the AI prompt.

The market-context layer includes official daily U.S. Treasury par yields (2Y, 5Y, 10Y and 30Y) and display-only TradingView embeds for OANDA NAS100, US30, US500 and XAUUSD references. The embedded quotes are not extracted or used as AI market confirmation. There is no licensed programmatic intraday quote feed or broad commercial news wire connected.

The media desk links to official Bloomberg Television, Bloomberg Radio and CNBC live players. MarketPulse does not rehost those streams or claim to provide an institutional squawk service.
## Technology

- Next.js App Router + TypeScript
- Tailwind CSS
- Lucide icons
- Supabase/PostgreSQL schema, RLS policies, SSR auth, personal watchlists, saved events and private research notes (project connection pending)
- Server-side Gemini event interpretation with source-verification constraints, atomic per-IP usage limits (4/minute and 30/day) and optional persistent analysis history (API key required)
- Vercel production hostname recorded in repository metadata; live deployment verification pending

## Local development

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Project status

**Phase 5 — Multi-source event intelligence and personal workspace.** The repository now contains source adapters for BLS scheduled and published releases, BEA Personal Income and Outlays, the FOMC calendar, Federal Reserve announcements, State Department press releases and OFAC Recent Actions. It includes date-precision handling, verification explanations, upcoming/published filters, source check timestamps, on-demand Gemini analysis, idempotent analysis persistence, private event research notes, watchlists, saved events, account deletion and private beta feedback collection. The market desk shows daily Treasury yields and display-only TradingView references; it does not claim intraday market confirmation. CI runs dependency audit, type-check, lint, tests and production build. The Supabase project and provider credentials are not connected in the build session, so account persistence, scheduled ingestion and Gemini analysis require owner-side configuration before full live operation. The repository homepage points to a Vercel hostname, but the deployed revision and runtime health have not been verified.

## Release readiness

See [the complete public-beta go-live checklist](docs/GO-LIVE-CHECKLIST.md) for Supabase migrations, Vercel configuration, GitHub Actions secrets, legal launch gates and live acceptance tests. Once the production environment is configured, run `npm run release:smoke -- https://your-production-host` or trigger the GitHub **MarketPulse live smoke tests** workflow.

The GitHub repository metadata currently points to `https://marketpulse-rouge-ten.vercel.app`; that pointer is not treated as proof of a healthy deployment. Production configuration and live smoke tests are still required.

## Documentation

- [Product specification](docs/PRODUCT-SPEC.md)
- [System architecture](docs/SYSTEM-ARCHITECTURE.md)
- [Data sources and provenance](docs/DATA-SOURCES.md)
- [Engineering skills](docs/ENGINEERING-SKILLS.md)
- [Event analysis contract](docs/EVENT-ANALYSIS-CONTRACT.md)
- [Testing strategy](docs/TESTING-STRATEGY.md)
- [Database and authentication](docs/DATABASE-AND-AUTH.md)
- [User workspace and private notes](docs/USER-WORKSPACE.md)
- [Deployment and live smoke tests](docs/DEPLOYMENT.md)
- [Market data licensing decision](docs/MARKET-DATA-LICENSING.md)
- [Privacy and terms drafts](app/privacy/page.tsx) and [terms](app/terms/page.tsx) — operator placeholders and legal review are required before launch.

## Safety and limitations

MarketPulse is an informational research tool, not financial advice, a broker, an execution system or a signal service. Market data may be delayed, incomplete or unavailable. Always verify important information with the original publisher and your own market-data provider.
