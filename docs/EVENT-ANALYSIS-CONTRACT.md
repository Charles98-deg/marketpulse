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
