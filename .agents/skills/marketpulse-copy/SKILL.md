---
name: marketpulse-copy
description: Write or revise MarketPulse interface labels, event summaries, explanations, alerts, empty states and product copy.
---

# MarketPulse Copy Skill

Adapted for this product from the plain-language and interface-copy principles in Taste Skill's Taste Copywriting guide. See the upstream repository and license references in docs/ENGINEERING-SKILLS.md.

## Principles

- Say what happened, who reported it and when.
- Prefer concrete nouns and familiar verbs.
- Keep labels short, but never sacrifice meaning for brevity.
- State uncertainty plainly: "not verified", "source time unavailable", "market data delayed".
- Distinguish "reported", "confirmed", "interpreted" and "observed".
- Never turn a hypothesis into a declarative fact.
- Never invent urgency, certainty, causality, impact or outcomes.
- Never use "real-time" unless latency is measured and disclosed.
- Avoid vague terms such as "major move", "smart insight", "market is reacting" without evidence.
- Do not use "bullish" or "bearish" without stating the conditional evidence and timeframe.

## UI labels

- Buttons name the action and target: "Open source", "Show event details", "Clear filters".
- Status labels describe system state, not marketing language.
- Empty states explain why nothing is shown and the next useful action.
- Errors name the failed operation and whether retry is safe.
- Keep timestamps explicit about timezone.
- Put data limitations next to the data they qualify.

## Event summaries

Use this order where relevant:
1. What the source says.
2. What is confirmed versus unconfirmed.
3. Why the event may matter to each affected instrument.
4. What observable evidence would support or weaken the interpretation.
5. What is unknown.

Do not imply the event caused a price move merely because the move followed it.
