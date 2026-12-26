# Data sources and provenance

## Source policy

Prefer official primary sources for scheduled macroeconomic events. Use third-party discovery feeds only as discovery inputs until an attributable original publisher is identified. Respect licensing, rate limits, robots policies and publisher terms. Do not bypass paywalls or access controls.

## Initial source candidates

| Publisher | Coverage | Role |
|---|---|---|
| US Bureau of Labor Statistics | CPI, employment and related releases | Primary release source |
| US Bureau of Economic Analysis | PCE, GDP and income releases | Primary release source |
| Federal Reserve | FOMC statements, minutes and official communications | Primary policy source |
| Official Treasury sources | Treasury announcements and data | Primary source where relevant |



## Required provenance fields

- Publisher name and stable source identifier.
- Canonical source URL.
- Publisher publication timestamp, including timezone when available.
- MarketPulse first-received timestamp in UTC.
- Last-checked timestamp and adapter health.
- Original content or structured payload reference.
- Verification state and reason.
- Source terms/licensing notes.

## Freshness vocabulary

- **Live:** measured latency meets a documented threshold for that source.
- **Delayed:** provider or publisher delay is known and disclosed.
- **Unknown:** freshness cannot currently be established.
- **Stale:** last successful update exceeds the source-specific threshold.
- **Disconnected:** adapter is not operating or credentials/configuration are absent.

Never claim a universal real-time feed. Do not treat multiple syndicated copies of one wire report as independent corroboration.

## Market data

Market quotes, yields, DXY and volatility measures require a separate provider review. Record provider, instrument mapping, exchange/venue where applicable, timestamp, timezone and delay/entitlement limitations. TradingView widgets may be useful for display but do not automatically grant access to underlying data for server-side analysis.

## Active adapter: BLS Public Data API

MarketPulse currently has a server-side adapter for three monthly BLS series:

| Series ID | Measure | Unit / adjustment |
|---|---|---|
| `CUSR0000SA0` | CPI-U, all items, U.S. city average | Index, seasonally adjusted |
| `LNS14000000` | Civilian unemployment rate | Percent, seasonally adjusted |
| `CES0000000001` | Total nonfarm employment | Thousands of employees, seasonally adjusted |

- Official API documentation: https://www.bls.gov/developers/
- Endpoint: `https://api.bls.gov/publicAPI/v1/timeseries/data/` without a registration key; v2 is selected when `BLS_REGISTRATION_KEY` is configured.
- The adapter requests a bounded two-year window in one batch and normalizes monthly observations.
- `GET /api/economic-data` serves the data to the browser; the upstream request remains server-side.
- The configured cache target is one hour. This is a data retrieval interval, not a promise that the source publishes new observations hourly.
- BLS v1 unregistered access is limited to 25 queries per day; registered v2 access has higher published limits. Keep the adapter batched and cached.
- BLS publishes monthly statistical observations, not streaming market prices. The UI must describe them as latest published observations.
- Publisher publication time is not returned as an event timestamp in this normalized series response. MarketPulse therefore displays its own retrieval/check time separately and does not invent a publication timestamp.
- BLS observations may be revised. The current adapter exposes the latest returned series values; revision history and original release documents remain future work.

The connector reports an unavailable state when the request fails or the response is malformed. It does not substitute illustrative values.

### BLS scheduled-release calendar

MarketPulse also consumes the BLS-published iCalendar feed:

- Feed: https://www.bls.gov/schedule/news_release/bls.ics
- Human-readable schedule: https://www.bls.gov/schedule/
- Endpoint: `GET /api/economic-calendar`
- Refresh/cache target: six hours.
- The feed's `TZID=US-Eastern` values are converted to UTC on the server; the browser renders the resulting timestamp in the viewer's local timezone.
- The calendar contains scheduled publication events, not surprise headlines or actual release values.
- Event titles and scheduled times are attributed to BLS. The general BLS schedule is linked because the calendar record does not provide an individual release URL.
- A calendar outage is shown as unavailable; no example dates are substituted.
