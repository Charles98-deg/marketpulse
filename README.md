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

The primary-source layer includes three BLS monthly economic series, the official BLS upcoming release calendar, the Federal Reserve's monetary-policy RSS feed and an implemented BEA headline/core PCE adapter (BEA API key still required). The unified event stream combines published BLS CPI and Employment Situation releases, BEA Personal Income and Outlays releases, official State Department foreign-policy statements, upcoming BLS and FOMC calendar entries, official State Department foreign-policy statements, and Federal Reserve announcements. No broad multi-publisher breaking-news feed or programmatic market-price provider is connected; TradingView embeds display OANDA reference charts only.

## Technology

- Next.js App Router + TypeScript
- Tailwind CSS
- Lucide icons
- Supabase/PostgreSQL schema, RLS policies, SSR auth, personal watchlists and saved-event features (project connection pending)
- Server-side AI provider integration (planned; keys must never be exposed to the browser)
- Vercel deployment (planned)

## Local development

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Project status

**Phase 4 — Primary-source event stream and account foundation.** The terminal combines official BLS scheduled releases and Federal Reserve monetary-policy announcements. It also retrieves BLS monthly CPI, unemployment and employment observations. Supabase SSR clients, an email/password auth flow, an initial PostgreSQL migration and row-level security policies are prepared. The Supabase project is not yet connected, so database execution and sign-in are not yet operational. A server-side Gemini interpretation path is implemented for published Federal Reserve announcements (API key required); it is constrained to conditional instrument channels and never invents market confirmation. Broad headline ingestion and programmatic market-data integration remain under development. Display-only TradingView embeds provide OANDA reference charts without exposing quote data to the analysis pipeline. The market context panel includes official daily U.S. Treasury yields, clearly separated from intraday market quotes. The terminal also links to official Bloomberg Television, Bloomberg Radio and CNBC live players without rehosting their streams. BLS observations are not intraday market data.

## Documentation

- [Product specification](docs/PRODUCT-SPEC.md)
- [System architecture](docs/SYSTEM-ARCHITECTURE.md)
- [Data sources and provenance](docs/DATA-SOURCES.md)
- [Engineering skills](docs/ENGINEERING-SKILLS.md)
- [Event analysis contract](docs/EVENT-ANALYSIS-CONTRACT.md)
- [Testing strategy](docs/TESTING-STRATEGY.md)
- [Database and authentication](docs/DATABASE-AND-AUTH.md)

## Safety and limitations

MarketPulse is an informational research tool, not financial advice, a broker, an execution system or a signal service. Market data may be delayed, incomplete or unavailable. Always verify important information with the original publisher and your own market-data provider.
