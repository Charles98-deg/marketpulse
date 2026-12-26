# Product specification

## Problem

Active traders monitor fragmented calendars, news publishers, official releases, media and price charts. They need to establish what happened, whether it is confirmed, why it may matter and whether market behaviour supports the interpretation.

## Product promise

MarketPulse is an event-to-market intelligence workspace. It organises attributable information and makes the boundary between fact, interpretation and observed response explicit. It does not predict prices or issue guaranteed trade signals.

## Initial users

Active discretionary traders focused on US equity indices and gold:
- NAS100
- US30
- US500
- XAUUSD

## MVP requirements

1. Chronological event feed with original source links.
2. Separate publisher timestamp and ingestion timestamp.
3. Explicit source status: live, delayed, unknown, stale or disconnected.
4. Event classification and instrument relevance.
5. AI analysis with facts, scenarios, uncertainty and invalidation conditions.
6. Watchlist for the four initial instruments.
7. Media links or authorised embeds.
8. Visible failure and empty states.

## Initial event coverage

Start with scheduled US macroeconomic releases: CPI, PCE, employment data and FOMC decisions/communications. Prefer primary publishers such as BLS, BEA and the Federal Reserve. Expand to developing geopolitical and other unscheduled events only after provenance and verification workflows work reliably.

## Non-goals for MVP

- Automated trading or broker connectivity.
- Buy/sell recommendations or guaranteed predictions.
- Paid subscriptions.
- Complex custom workspaces.
- Exhaustive global news coverage.
- Backtesting and strategy optimisation.

## Product quality measures

Measure detection latency, source attribution completeness, duplicate rate, source failure rate, classification accuracy, analysis usefulness, missing-event reports and incorrect interpretation reports. Validate against timestamped historical evidence without hindsight leakage.

## UX rules

- Never present demo data as live.
- Show missing or delayed data honestly.
- Make source and timestamps inspectable.
- Distinguish verified facts, interpretations, hypotheses and market observations.
- Show when AI analysis is unavailable or based on incomplete evidence.
