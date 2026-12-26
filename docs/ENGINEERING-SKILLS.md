# Engineering Skills and Upstream References

MarketPulse uses a small set of repository-local agent skills under `.agents/skills/`. They are adapted to this product rather than blindly installing every upstream agent, hook, command, dependency or design rule.

## Adopted sources

| Source | What MarketPulse adopts | What it does not mean |
|---|---|---|
| [Everything Claude Code (ECC)](https://github.com/affaan-m/ECC) | Plan → implement → test → review → verify; reusable agent instructions; security and context discipline; continuous improvement. | We are not copying all 329 skills, 72 agents, hooks or platform-specific configurations into this repository. |
| [Impeccable](https://github.com/pbakaus/impeccable) | Product context before design, named design operations, critique, accessibility/performance/responsive audits, polish after usability. | We are not running its CLI, hooks or live browser overlay through GitHub file editing. |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | Distinctive visual direction, design intent, concise interface copy, truthful labels, useful empty/error states and mobile-aware communication. | We are not copying the full asset library, demos, browser scripts or unrelated skill packages. |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Design-system thinking, consistent tokens, platform-aware patterns, responsive/accessibility checklists and deliberate visual choices. | We are not importing its full searchable style database or Python/CLI tooling at this stage. |

## Licensing and attribution

Licenses checked in the upstream repositories at the time these references were reviewed:

- ECC — MIT License, copyright Affaan Mustafa (2026).
- Taste Skill — MIT License, copyright Leonxlnx (2026).
- UI UX Pro Max — MIT License, copyright Next Level Builder (2024).
- Impeccable — Apache License 2.0.

The MarketPulse skills in this repository are concise, product-specific workflows written for this project and informed by the public documentation of those projects. They are not verbatim reproductions of upstream skill files. If we later vendor or redistribute upstream source files, preserve the relevant license and copyright notices and review any bundled assets and third-party dependencies separately.

## How contributors and agents use these skills

Read root `AGENTS.md` for mandatory project rules. Then load the relevant skill before work:

- Engineering, APIs, ingestion, data, architecture or security: `.agents/skills/marketpulse-engineering/SKILL.md`
- Product flow, layout, visual design or components: `.agents/skills/marketpulse-product-design/SKILL.md`
- Interface copy and event explanations: `.agents/skills/marketpulse-copy/SKILL.md`
- UX critique, accessibility and responsive audit: `.agents/skills/marketpulse-ux-review/SKILL.md`

A skill is guidance, not proof of quality. Verify the actual implementation and tests.
