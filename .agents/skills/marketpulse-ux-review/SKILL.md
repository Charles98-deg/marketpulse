---
name: marketpulse-ux-review
description: Critique and audit MarketPulse interfaces for usability, visual quality, accessibility, responsive behaviour and misleading data presentation.
---

# MarketPulse UX Review Skill

This is a project-specific review checklist inspired by Impeccable's critique/audit workflow and UI UX Pro Max's design-system and responsive-quality practices.

## Critique — experience quality

Score each area 0 (missing), 1 (weak), 2 (adequate), 3 (strong):
- Purpose is immediately clear.
- Primary information has the strongest hierarchy.
- Event provenance is visible.
- Verification and freshness are not conflated.
- Facts and interpretation are visually distinct.
- Instrument relevance is understandable.
- Controls have clear labels and predictable behaviour.
- Density supports scanning rather than overwhelming.
- Empty and failure states explain the situation.
- Visual design is coherent and purposeful.

Fix the three most consequential issues first. A high aggregate score must not hide a critical evidence or safety failure.

## Audit — technical quality

Check:
- keyboard-only navigation;
- semantic landmarks and heading order;
- accessible names and selected/expanded states;
- visible focus indicators;
- text and non-text contrast;
- zoom and text resizing;
- reduced motion;
- mobile overflow at 320–375px;
- tablet layout around 768px;
- desktop layout around 1280–1440px;
- loading, empty, stale, disconnected, partial and error states;
- no fabricated live prices, timestamps, source claims or market events;
- no colour-only status communication.

## Severity

- P0: misleading market data, fabricated provenance, exposed secrets, critical interaction/accessibility blocker.
- P1: key workflow broken, evidence hidden, important mobile layout unusable.
- P2: confusing hierarchy, weak copy, non-critical interaction defect.
- P3: visual polish or minor consistency issue.

Report findings with screen/component, evidence, user impact, severity and a concrete fix. Do not report a check as passed if it was not actually performed.
