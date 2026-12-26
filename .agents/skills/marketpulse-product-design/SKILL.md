---
name: marketpulse-product-design
description: Shape MarketPulse user flows, dashboard structure, information hierarchy and visual design. Use when creating or revising product interfaces.
---

# MarketPulse Product Design Skill

This project skill adapts useful practices from Impeccable, Taste Skill and UI UX Pro Max. Consult their original repositories for the full tools and evolving reference material; this file records the project-specific operating method.

## Design before components

Before changing a screen, establish:
1. Who is using it? An active trader scanning event risk and market context.
2. What decision or task are they trying to complete?
3. What evidence do they need to trust the interface?
4. What is the primary action?
5. What must be visible immediately, and what can be progressive disclosure?
6. What happens when data is missing, delayed, stale or contradictory?

Do not start by choosing cards, gradients or component libraries.

## MarketPulse information hierarchy

The default scan order should be:
1. Event identity and importance.
2. Verification state and source identity.
3. Published time and MarketPulse received time.
4. Actual data or concise source facts.
5. Affected instruments.
6. Interpretation and conditional scenarios.
7. Market evidence and uncertainty.

Do not imply a directional trade instruction. Do not let a model-generated summary visually outrank the original evidence.

## Visual direction

- Professional financial research terminal; restrained, precise and calm.
- Dense enough for useful scanning, but not cramped.
- Strong typographic hierarchy and tabular numerals for prices, percentages and timestamps.
- Use colour to communicate semantic state, not decoration alone.
- Keep contrast high and labels legible at phone widths.
- Use a consistent spacing, radius, border and type scale.
- Prefer purposeful data visualizations over decorative charts.
- Avoid generic AI tropes: arbitrary purple gradients, glowing blobs, piles of nested cards, oversized icon tiles and ornamental animations.
- Do not add motion unless it communicates state or improves feedback.

## Interaction design

- Every clickable element must have a clear action and keyboard focus.
- Use buttons for actions, links for navigation, and labels for inputs.
- Provide loading, empty, error, disconnected, stale and partial-result states.
- Filters must visibly affect results and expose their selected state.
- Preserve selection where reasonable when filters change.
- Use progressive disclosure for deep evidence without hiding critical provenance.
- Respect reduced-motion preferences.
- Check at minimum narrow mobile, tablet and desktop widths.

## Review method

For each meaningful UI change:
1. Critique the screen's purpose and hierarchy before styling.
2. Identify the three highest-impact usability issues.
3. Fix the highest-priority issues before adding polish.
4. Audit keyboard operation, accessible names, focus, contrast and responsive overflow.
5. Check that sample data is unmistakably labelled.
6. Confirm that visual emphasis matches evidential importance.

Use the Impeccable vocabulary when useful: shape, critique, audit, distill, clarify, adapt, harden and polish. Apply the action to a named screen or component, not vaguely to the whole product.
