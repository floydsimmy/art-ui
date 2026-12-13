---
name: art-ui
description: Design, build or critique Art UI interfaces. Use for original UI/UX concepts, distinctive content, Art UI SDK projects and faithful Macro workflows. Separate new design work from scoped edits to an existing UI.
---

# Art UI

Start with the user's material. Read the brief, the current screen or code, the available data and permissions, and any locked decisions. Keep unrelated UI unchanged.

## Choose the right task

- **New design, redesign, another direction, or a brief with an open visual solution.** Follow [original design](references/original-design.md). Use the four Art UI agents, project history and shared duplicate check. Each new design must earn its own structure. An earlier screen is evidence of what has been tried. Never present a duplicate or an unchecked draft as a successful new design.
- **Continue or repair an existing design.** Keep its approved composition and behavior. Carry forward the user's feedback. Limit changes to the requested scope. A deliberate edit of the same work is a revision. Never call a new user's request a revision to evade duplicate detection.
- **Reproduce an explicitly supplied reference or Macro interaction.** Match the requested details and state transitions. Use [lookup instructions](references/lookup.md) and [interaction patterns](references/patterns.md) where relevant. Attribute the reference and do not offer it as a unique original. If originality and exact reproduction are both requested, clarify the conflict.
- **Review only.** Assess what exists against the task, constraints and rendered states. Report evidence and actionable fixes. No new concept registration is needed for a critique.

## Implement the chosen work

Use [integration](references/integration.md) for React 19, Next.js, agent-operable controls or the headless API. Look up specific primitives after the concept takes shape. Keep one owner per interaction. Respect project-specific constraints over examples. Keep run status visible, including while running. Give each screen at most one primary action. Preserve accessible names, contrast, focus and keyboard alternatives. Do not invent routes, business data or functionality.

Exercise the real flow at wide and narrow widths, with keyboard and touch. Verify relevant loading, selection, interruption, errors, permissions, recovery, dark mode and reduced motion. Inspect the rendered result and the first action. Report observed outcomes, remaining gaps and any sample content honestly.

## Reference material

The pinned [Macro baseline](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/docs/design-system-reference.md) documents behavior and visual decisions. Consult [workflows](references/workflows.md) for interaction details, [workspace](references/workspace.md) for collection panes and [foundations](references/foundations.md) for Macro styling when relevant. These are optional sources for new work. The repository includes offline source records. The lightweight npm package contains the design agents and summary datasets only. Check for `data/offline.jsonl` before attempting a source lookup.
