# MarketPulse — Agent Engineering Instructions

These instructions apply to every AI coding agent and human contributor working in this repository.

## Product truth

MarketPulse is an event-to-market intelligence workspace for NAS100, US30, US500 and XAUUSD. Its job is to help a trader establish what happened, whether it is verified, why it may matter, and what observable market evidence supports or contradicts an interpretation.

Never present MarketPulse as a prediction engine, broker, execution system or signal service. Do not make guaranteed-return claims or invent prices, headlines, economic values, timestamps, sources, market reactions or confidence scores.

Keep four concepts distinct:
1. **Source facts** — what an attributable source actually published.
2. **Interpretation** — a reasoned explanation, explicitly labelled as analysis.
3. **Hypothesis/scenario** — a conditional possibility, never a fact.
4. **Market confirmation** — timestamped observations from actual market data.

If evidence is missing, say so. Unknown is a valid state.

## Required engineering loop

For every non-trivial change:

1. Inspect the existing implementation and relevant product/architecture docs before editing.
2. State the user problem and acceptance criteria in the PR/commit description or task notes.
3. Plan the smallest coherent change. Prefer a modular monolith over premature services.
4. Implement typed contracts and validation at system boundaries.
5. Add or update tests for behaviour, edge cases and failure paths.
6. Run type-check, lint, tests and production build when execution is available.
7. Review the diff for security, accessibility, responsive behaviour, regressions and unnecessary complexity.
8. Update documentation and environment examples when behaviour or configuration changes.
9. Report exactly what changed and which checks actually ran. Never claim a check passed unless its result was observed.

For risky or cross-cutting work, create a branch and pull request rather than silently changing several unrelated areas.

## Data integrity and event provenance

- Keep source publication/event time separate from MarketPulse ingestion/receipt time.
- Store original source URL, publisher identity and source identifier.
- Preserve source payloads or a traceable normalized representation when legally and technically appropriate.
- Do not overwrite story history; model updates as new observations or revisions.
- Deduplicate syndicated copies without treating them as independent corroboration.
- Record source health, latency and failure state.
- A connector outage must not be rendered as an empty, healthy feed.
- Do not call a feed live until measured ingestion latency supports that description.
- Scheduled-release actual, forecast and previous values must include units, reference period, release time and forecast-provider provenance. Preserve revisions.
- Never compare values with incompatible units, periods or seasonal-adjustment bases.
- Historical evaluation must avoid look-ahead and hindsight leakage.

## Security and privacy

- Secrets and provider credentials belong only in server-side environment variables or a managed secret store.
- Never commit .env files, tokens, private keys, service-role keys or real user data.
- Validate and constrain external URLs; defend against SSRF, unsafe redirects and oversized payloads.
- Treat provider content, RSS descriptions, HTML and AI output as untrusted input.
- Sanitize rendered content; do not render arbitrary provider HTML.
- Apply rate limits and payload limits to public endpoints.
- Use least-privilege permissions for GitHub Actions and deployment.
- Do not bypass paywalls, access controls, robots policies or provider licensing.
- Follow each provider's terms, attribution and redistribution restrictions.

## Frontend quality

- Build for active traders who need to scan quickly under time pressure.
- Prioritize hierarchy, readable numbers, timestamps, source identity, status and evidence.
- Use a deliberate visual system; do not fall back to generic AI dashboard patterns.
- Avoid decorative gradients, excessive cards, redundant labels and meaningless charts.
- Make all controls keyboard-operable with visible focus states and accessible names.
- Respect reduced motion, contrast and responsive layouts.
- Design loading, empty, stale, disconnected, partial-data and error states as first-class states.
- Never make illustrative fixtures look like live information.
- Use realistic but explicitly labelled examples only.

## Copy and communication

Use concise, literal language. Name the event, source, time, state and consequence. Avoid hype, unexplained jargon and false urgency. Buttons describe the action and object. Errors say what failed and what can be done next. Never say an action succeeded before the system confirms it.

## Definition of done

A change is not done merely because it compiles or looks polished. It must satisfy its acceptance criteria, preserve data truth, handle expected failures, be accessible and responsive, have suitable tests, and be documented. If execution or provider access is unavailable, clearly mark verification as pending.
