# Market Data Licensing Decision

## Current state

MarketPulse does not ingest programmatic intraday prices for NAS100, US30, US500 or XAUUSD.

- TradingView widgets are display-only reference charts using the configured OANDA symbols. Their values are not extracted or sent to Gemini.
- The U.S. Treasury daily par yield curve is retrieved from an official public source and displayed as dated daily macro context, not as intraday confirmation.
- No third-party quote provider is currently authorized for public display and AI processing.

## Provider requirements

A provider must explicitly permit the intended use:

1. Public display in a multi-user SaaS, including the public beta.
2. Server-side processing and derived analysis.
3. Display of source attribution, timestamps and any required delay labels.
4. Coverage for all four instruments or a clearly documented split across providers.
5. API quotas sufficient for the refresh cadence and expected beta audience.
6. Access from the intended hosting region and reasonable uptime.
7. A sustainable cost after the free trial or beta period.

## Why the free Twelve Data tier is not connected

Twelve Data's official pricing page describes the Basic plan as intended for testing and side projects, with data use limited to internal testing, evaluation or development. It does not grant the public SaaS redistribution/display rights MarketPulse needs. MarketPulse therefore must not use the Basic plan as a public quote feed.

Reference: https://twelvedata.com/pricing

## Product behaviour until a provider is licensed

- Do not display fabricated or cached sample prices.
- Keep intraday market confirmation as unavailable.
- Continue to show the official daily Treasury yield context with its effective date.
- Keep TradingView charts as external display references only.
- Do not let Gemini claim that the market confirmed or rejected an event without timestamped, attributable observations.
- Revisit provider selection when a suitable licence and budget are available.
