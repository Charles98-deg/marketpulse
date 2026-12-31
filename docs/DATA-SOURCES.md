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
- Refresh/cache target: 15 minutes when assembled into the unified event feed.
- The feed's `TZID=US-Eastern` values are converted to UTC on the server; the browser renders the resulting timestamp in the viewer's local timezone.
- The calendar contains scheduled publication events, not surprise headlines or actual release values.
- Event titles and scheduled times are attributed to BLS. The general BLS schedule is linked because the calendar record does not provide an individual release URL.
- When the live iCalendar feed is blocked, MarketPulse can display a bounded snapshot of the official BLS CPI and Employment Situation schedule pages. The current snapshot contains 2027 dates and is explicitly marked as a snapshot last verified on 2026-12-31; it is not represented as a live calendar feed.
- CPI schedule: https://www.bls.gov/schedule/news_release/cpi.htm
- Employment Situation schedule: https://www.bls.gov/schedule/news_release/empsit.htm
- Snapshot records retain the BLS publisher, official schedule URL, scheduled Eastern time converted to UTC, and a warning to re-check the publisher page before the event.
- A calendar outage without a verified snapshot is shown as unavailable; no illustrative dates are substituted.

## Active adapter: Federal Reserve monetary-policy RSS

- Feed: https://www.federalreserve.gov/feeds/press_monetary.xml
- Feed directory: https://www.federalreserve.gov/feeds/feeds.htm
- Endpoint: `GET /api/federal-reserve/announcements`
- Coverage: official monetary-policy press releases, FOMC statements, minutes and related notices included in the Board's monetary-policy RSS feed.
- Refresh/cache target: 15 minutes.
- RSS `pubDate` is preserved as the publisher timestamp; MarketPulse records a separate receipt timestamp.
- Article links are accepted only when they use HTTPS and the `federalreserve.gov` host or a subdomain.
- An item is labelled official-source confirmed only because it appears in the Board's own RSS feed. This does not verify external claims or prove market impact.
- The feed is a bounded publisher feed, not a comprehensive breaking-news service and not a low-latency institutional squawk.

## BEA PCE adapter with FRED secondary fallback

The BEA connector is implemented for the National Income and Product Accounts (NIPA) dataset, Table `T20304` — Table 2.3.4, *Price Indexes for Personal Consumption Expenditures by Major Type of Product*.

| Line | Measure |
|---|---|
| 1 | Headline PCE price index |
| 25 | PCE price index excluding food and energy (core PCE) |

- Official reference: https://www.bea.gov/data/personal-consumption-expenditures-price-index
- API documentation: https://apps.bea.gov/api/_pdf/bea_web_service_api_user_guide.pdf
- Endpoint: `GET /api/bea-pce`
- Optional server-side key: `BEA_API_KEY`. When configured, MarketPulse prefers the direct BEA API. When absent or the BEA request is unavailable, it falls back to the FRED CSV distribution of BEA-origin `PCEPI` and `PCEPILFE` series.
- The adapter requests a bounded two-year monthly window and only the two configured line numbers.
- Refresh target: one hour. BEA advises clients to respect release schedules, avoid retrieving unchanged data unnecessarily, and handle HTTP 429 throttling with the Retry-After interval.
- The panel displays index levels, not monthly or annual inflation rates. It does not infer percentage changes or consensus surprises from the index without a separately verified calculation contract.
- FRED fallback values are explicitly attributed to the Federal Reserve Bank of St. Louis and described as secondary-distributed BEA-origin observations. Index levels are not inflation rates.

## Market reference widgets (display-only)

MarketPulse embeds official TradingView Symbol Overview widgets for these OANDA reference instruments:

| MarketPulse symbol | TradingView symbol | Reference instrument |
|---|---|---|
| NAS100 | `OANDA:NAS100USD` | US Nas 100 |
| US30 | `OANDA:US30USD` | US Wall St 30 |
| US500 | `OANDA:SPX500USD` | S&P 500 |
| XAUUSD | `OANDA:XAUUSD` | Gold Spot / USD |

- Widget documentation: https://www.tradingview.com/widget-docs/widgets/charts/symbol-overview/
- Market availability and data-level disclosure: https://www.tradingview.com/widget-docs/markets/
- The widgets are third-party display embeds. MarketPulse does not extract, cache, transform, redistribute or send widget data to AI analysis.
- OANDA reference prices may differ from a user's broker CFD contract, spread, session and execution price.
- TradingView and the selected provider determine session state, quote availability and any delay. The interface does not promise institutional low-latency data.

## BLS published-release Atom feeds

In addition to the forward release calendar and the BLS time-series API, the unified event stream now ingests the publisher's Atom feeds for:

- CPI: https://www.bls.gov/feed/cpi.rss
- Employment Situation (payrolls and unemployment): https://www.bls.gov/feed/empsit.rss
- Official feed directory: https://www.bls.gov/feed/

These feeds include the original release title, publisher publication timestamp, official release URL and a publisher-written summary containing the released figures. The adapter validates BLS-hosted HTTPS article links and converts publication times to UTC. A BLS feed item is marked official-source confirmed because it appears in the publisher's own feed; this does not establish market impact or independent corroboration.

## BEA Personal Income and Outlays news RSS

- Official feed: https://apps.bea.gov/rss/rss.xml
- Connector: `lib/sources/bea-news.ts`
- The adapter filters the `Personal Income and Outlays` item and retains its title, publisher timestamp, official BEA article URL, summary, current/previous personal-income percent changes, PCE spending percent change and dollar change, and next-release date.
- Endpoint integration: unified `GET /api/events` and protected `POST /api/ingest`.
- The RSS item does **not** provide headline or core PCE price-index inflation rates. MarketPulse labels that missing information explicitly. The separate BEA NIPA PCE index adapter prefers `BEA_API_KEY` and falls back to FRED's BEA-origin PCE index series when the direct key is unavailable.

## Official live media links

The terminal provides outbound links to publisher-owned players:

- Bloomberg Television: https://www.bloomberg.com/live/us
- Bloomberg Radio: https://www.bloomberg.com/live/radio
- CNBC Live TV: https://www.cnbc.com/live-tv/

MarketPulse does not rehost, extract or redistribute these streams. Access, authentication, advertisements and geographic availability remain under publisher control. These links are not represented as a dedicated institutional squawk service.

## Federal Reserve FOMC meeting calendar

- Official calendar: https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm
- Connector: `lib/sources/fomc-calendar.ts`
- Future two-day meeting ranges are parsed into scheduled event records.
- The first meeting day is stored as a date-only value. No meeting start time or statement publication time is inferred.
- The Federal Reserve states that future meeting dates are tentative until confirmed at the preceding meeting; those entries are therefore labelled `developing`, not confirmed.

## U.S. Department of State press releases

- Official RSS feed directory: https://www.state.gov/rss-feeds
- Press release feed: https://www.state.gov/rss-feed/press-releases/feed/
- Connector: `lib/sources/state-department.ts`
- The adapter retains title, article URL, GUID, publisher timestamp, office attribution, document type, stated location and publisher-written article text.
- Records are categorized as geopolitics and mapped to all four monitored instruments as a relevance prompt, not as a claim of price impact.
- The event is marked as an official publication. This confirms that the Department published the statement; it does not independently verify every underlying claim.

## OFAC Recent Actions index

- Official index: https://ofac.treasury.gov/recent-actions
- OFAC retired its RSS feed in January 2025, so MarketPulse does not use the retired feed.
- Connector: `lib/sources/ofac-recent-actions.ts`
- The adapter reads the public official index and retains the latest action headline, release date, category and original OFAC notice URL.
- The index listing provides headline and date only. When a user requests AI analysis, MarketPulse retrieves the linked official notice on demand and extracts its introductory paragraphs, section headings and related State Department press-release links. Individual SDN-list personal identifiers are deliberately excluded from the AI context. If notice retrieval fails, analysis remains unavailable. The headline/date publication is verified; the full designation details remain available at the original OFAC link.

## U.S. Treasury daily par yield curve

- Official data page: https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView
- Official XML/CSV feed documentation: https://home.treasury.gov/treasury-daily-interest-rate-xml-feed
- Connector: `lib/sources/treasury-yields.ts`
- MarketPulse reads the 2-year, 5-year, 10-year and 30-year par yields and computes the change in basis points versus the previous published Treasury observation.
- The Treasury states that the curve is based on closing market bid prices and indicative quotations obtained at approximately 3:30 PM each business day. This is daily macro context, not an intraday quote and not proof of a reaction to a specific event.
- The widget displays the observation's effective date and the source check time separately.


## Secondary macro-data fallback

When direct BLS or BEA server access is unavailable, MarketPulse can use the Federal Reserve Bank of St. Louis FRED CSV distribution of the same originating-agency series:

- BLS-origin series: CPIAUCSL, UNRATE and PAYEMS.
- BEA-origin PCE series: PCEPI and PCEPILFE.

FRED is the immediate publisher in this fallback path; BLS and BEA remain the originating agencies. The interface must display the FRED attribution and must not describe these fallback observations as direct BLS or BEA API responses. The observations are monthly, may be published or revised after the originating agency's release, and are not intraday market data. Index levels must not be described as inflation rates.

