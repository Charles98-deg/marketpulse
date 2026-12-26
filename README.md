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

The first ingestion milestone will focus on scheduled US macroeconomic releases from primary sources. Real integrations will be added only with documented source terms, timestamp handling and failure states. Any illustrative UI data must be visibly labelled as demo data.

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

**Phase 2 — Event-intelligence workspace.** The browser interface now supports local search, category and instrument filters, selectable event records, provenance fields, facts, interpretation and uncertainty. Its bundled records are fictional walkthrough fixtures, not current events. Live news ingestion, market quotes, AI analysis, authentication and persistence are not yet connected. The interface must not be mistaken for a live data service.

## Documentation

- [Product specification](docs/PRODUCT-SPEC.md)
- [System architecture](docs/SYSTEM-ARCHITECTURE.md)
- [Data sources and provenance](docs/DATA-SOURCES.md)
- [Event analysis contract](docs/EVENT-ANALYSIS-CONTRACT.md)
- [Testing strategy](docs/TESTING-STRATEGY.md)

## Safety and limitations

MarketPulse is an informational research tool, not financial advice, a broker, an execution system or a signal service. Market data may be delayed, incomplete or unavailable. Always verify important information with the original publisher and your own market-data provider.
