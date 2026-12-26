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

Specific endpoints, formats, update frequency and permitted reuse must be checked and documented before enabling an adapter.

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
