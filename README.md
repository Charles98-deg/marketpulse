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

The BLS integration now provides three official monthly economic series (CPI-U, unemployment and total nonfarm employment) plus the official BLS upcoming release calendar. These are scheduled publications and latest published observations, not live market quotes. The separate news/event stream remains illustrative until a headline ingestion pipeline is connected.

## Technology

- Next.js App Router + TypeScript
- Tailwind CSS
- Lucide icons
- Supabase/PostgreSQL (planned; not yet connected)
- Server-side AI provider integration (planned; keys must never be exposed to the browser)
- Vercel deployment (planned)

## Local development

Requirements: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Project status

**Phase 3 — First primary-source adapter.** The terminal now includes server-side BLS connectors for CPI-U, unemployment and nonfarm employment observations and the official upcoming release calendar. Both have explicit loading and source-failure states. The separate news event stream still uses fictional walkthrough fixtures. Live headline ingestion, market quotes, AI analysis, authentication and persistence remain under development. The BLS data is cached and must not be mistaken for intraday market data.

## Documentation

- [Product specification](docs/PRODUCT-SPEC.md)
- [System architecture](docs/SYSTEM-ARCHITECTURE.md)
- [Data sources and provenance](docs/DATA-SOURCES.md)
- [Engineering skills](docs/ENGINEERING-SKILLS.md)
- [Event analysis contract](docs/EVENT-ANALYSIS-CONTRACT.md)
- [Testing strategy](docs/TESTING-STRATEGY.md)

## Safety and limitations

MarketPulse is an informational research tool, not financial advice, a broker, an execution system or a signal service. Market data may be delayed, incomplete or unavailable. Always verify important information with the original publisher and your own market-data provider.
