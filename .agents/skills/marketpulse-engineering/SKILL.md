---
name: marketpulse-engineering
description: Plan, implement, test, review and secure MarketPulse features. Use for all backend, data, API, architecture, integration and repository changes.
---

# MarketPulse Engineering Skill

Follow the repository's root AGENTS.md first. This skill adapts the engineering workflow ideas of ECC (Everything Claude Code) to this specific product; it is not a wholesale copy of ECC.

## Workflow

### 1. Reconnaissance
- Read the relevant files, docs and tests before proposing edits.
- Trace the data flow from provider/source to ingestion, normalized event, API and UI.
- Identify existing contracts and dependencies; do not introduce a parallel abstraction without need.
- Confirm current branch, working tree and existing CI state where tooling permits.

### 2. Plan
Write a short implementation plan with:
- user-facing outcome;
- files/modules likely to change;
- data and security implications;
- acceptance criteria;
- tests and verification steps.
Keep the change bounded. Avoid speculative infrastructure.

### 3. Test-first where practical
- Define expected behaviour and edge cases before implementation.
- Add tests for normal, malformed, missing, stale, duplicate and provider-failure cases as relevant.
- Prefer deterministic fixtures and injected clocks/providers over network-dependent tests.
- Do not make production tests depend on live market hours or third-party availability.

### 4. Implement
- Use TypeScript strict typing and runtime validation at external boundaries.
- Keep provider-specific parsing behind adapters.
- Normalize provider data into a stable internal event contract.
- Keep ingestion independent from AI analysis; raw evidence must remain available when AI is unavailable.
- Make retries bounded and idempotent; use backoff for transient failures.
- Use explicit timeouts, request limits and observability.
- Make errors actionable without leaking secrets.

### 5. Verify
Run, where available:
- npm run typecheck
- npm run lint
- project tests
- npm run build

Inspect the actual exit status and logs. If unable to run a command, say why and leave the check pending.

### 6. Review
Review the final diff for:
- correctness and regression risk;
- source attribution and timestamp handling;
- unsafe input, SSRF, secret leakage and injection;
- accessibility and responsive behaviour;
- unnecessary dependencies and cost;
- missing tests/docs.

## MarketPulse-specific rules

- No fabricated market prices or real-world events.
- Facts, interpretations, scenarios and market confirmation remain separate.
- Use explicit states: confirmed, developing, unverified; and fresh, delayed, stale, unknown, disconnected as separate dimensions.
- Record published_at and received_at separately in UTC.
- Never infer market causality from simple temporal correlation.
- A source's existence is not proof that a report is confirmed.
- One wire story republished by multiple outlets is not independent corroboration.
- AI analysis must cite the evidence records it used and expose missing inputs.
- Keep event history append-only or revision-aware.
- Preserve units, release periods, forecast source and revisions for economic data.
