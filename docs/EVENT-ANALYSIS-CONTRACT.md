# Event analysis contract

## Purpose

Produce a transparent research brief from attributable evidence. The model is an interpretation layer, never the source of truth.

## Required output

1. **Event:** concise description and category.
2. **Verification:** confirmed, developing, unverified or disputed, with rationale.
3. **Evidence:** original publishers, links and timestamps.
4. **Release data:** actual, consensus/forecast and previous values, units, provider attribution and revisions where relevant.
5. **Surprise:** calculation only when values are comparable and units/periods are clear.
6. **Potential relevance:** explain plausible channels to NAS100, US30, US500 and XAUUSD.
7. **Scenarios:** conditional possibilities, not predictions.
8. **Observed response:** market prices/cross-asset evidence with provider and timestamp, or explicitly unavailable.
9. **Uncertainty:** missing, conflicting or low-quality evidence.
10. **Invalidation:** evidence that would weaken or contradict the interpretation.

## Language constraints

- Label facts separately from interpretations and hypotheses.
- Avoid causal certainty from simple temporal correlation.
- Never turn a headline into an automatic buy/sell instruction.
- Do not infer a price response without timestamped market data.
- Do not invent forecasts, consensus values, quotes or source confirmations.
- State when there is insufficient evidence.

## Failure behaviour

If AI is unavailable, show the event and raw evidence without analysis. If source evidence is incomplete, downgrade verification and explain what is missing. Version every analysis and retain the evidence references used to produce it.

## Current AI implementation boundary

The first AI analysis path is implemented for published Federal Reserve monetary-policy announcements only. Scheduled BLS calendar entries are deliberately ineligible until the publisher releases actual data.

- Endpoint: `POST /api/analysis` with a server-resolved `eventId`; clients cannot submit arbitrary source facts.
- Provider: Gemini Interactions API, model `gemini-3.8-flash`.
- Output: constrained JSON with a summary, why the event may matter, conditional instrument transmission channels, confirmation evidence, contrary evidence, uncertainties and items to watch.
- The model is instructed not to create trade directions, price targets, consensus values or market reactions.
- Each instrument channel is limited to the event's affected-instrument list.
- Market confirmation is set by the application to `not_available` until timestamped market data is connected.
- Requests use `store: false`; only public publisher material is sent. No account or personal user data is sent to Gemini.
- Successful analyses are cached server-side for six hours to constrain repeat API calls.
- `GEMINI_API_KEY` is server-only. If it is missing, the event and raw source evidence remain available and the analysis action returns an explicit configuration error.
- Successful analyses are upserted idempotently into `ai_analyses` when Supabase service-role configuration and the source event row are available. The public history endpoint reads only `visibility=public` rows with no user owner. If persistence is unavailable, the analysis remains usable and the UI states that it was not saved.

This implementation is an interpretation aid, not a source-verification engine or a calibrated prediction model.

## OFAC headline-only records

The OFAC index provides only a headline and date. If a user requests analysis, the server retrieves the linked official notice on demand. The AI context contains the first introductory paragraphs, section headings and titles of related State Department releases. Individual names, dates of birth, passport numbers, addresses and other SDN-list personal identifiers are deliberately excluded from the model input. If the official notice cannot be retrieved, the API returns insufficient evidence and does not generate analysis.
