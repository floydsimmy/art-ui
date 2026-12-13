---
name: art-ui
description: Use for designing, implementing, extending, or reviewing interfaces with Art UI, Macro’s design system or Macro-style UX. Applies to reproducing a source workflow and to translating its interaction patterns into a new product using Vercel UI SDK. Activate for explicit Macro or Art UI work or a project using art-ui.
---

# Art UI

Start with Macro's public baseline at [8d27174a72](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/docs/design-system-reference.md). Keep the user's domain, terminology, data and task. Apply explicit user customizations only to their stated scope. A radius preference for one product, for example, changes neither the package defaults nor a second product. Do not silently blend in an unrelated design system. Respect active project instructions and flag unresolved conflicts before committing to a different design.

## Use the captured system

Read [lookup instructions](references/lookup.md). From this skill's directory run `node scripts/lookup.mjs summary` to discover names. Read only the relevant records. Use [interaction patterns](references/patterns.md) to find examples spanning navigation, data, editing, commands, agent permissions, scheduling, motion and mobile alternatives.

For a component, inspect `component`, then a matching `demo` or shared `source`. For a workflow, inspect `feature`, `view` and `uses`. Check `rules`, the owning implementation, and tests for exceptions. For appearance, use `styles`, `preset` and `icons`. If the gallery lacks an entry, search `paths` for the implementation or tests. Look beyond static metadata before making claims about runtime behavior. Keep project-specific overrides separate from this baseline.

## Work from the user's task

1. Identify the object, current location, action the person came for, next destination and way back. Trace the same flow in the closest Macro reference. For each consequential choice distinguish an explicit rule, behavior observed in a particular feature, or a new application of the pattern.
2. Read [Choose the workspace surface](references/workspace.md) when the brief leaves the main view open. Match its layout to the decision users need to make from the visible data. Read [Foundations](references/foundations.md) for type, color, depth, materials, shape and iconography. Read the relevant sections of [Workflows](references/workflows.md) for composition, input, focus, actions, permissions, loading and recovery. For a feature-specific task follow [Source map](references/source-map.md) to the matching upstream example. Check the referenced implementation when a detail matters or sources disagree.
3. For an existing flow, match its hierarchy, control roles, density, user states and transitions from entry to recovery. For a new concept, carry those decisions into the user's vocabulary. Add a control only if the task supplies a reason and a working outcome. Keep repeated data scannable. Omit speculative dashboards, duplicate headings, decorative status badges, explanatory filler and repeated primary actions.
4. Use [Integration](references/integration.md) when writing code. Prefer the existing project primitives with equivalent behavior. Art UI supplies foundations and UI SDK definitions. Keep data and permissions in the feature. Give the interaction one owner.
5. Inspect the rendered landing and selected states. Check which surface owns the workspace and whether the user can see relationships and take the first action without opening a record. Exercise the flow at wide and narrowed pane widths, with keyboard and touch. Test light and dark, long content, reduced motion, limited permissions, pending, success, failure and retry where applicable. Inspect focus after opening, closing or removing something. Verify agent names and actions when using the SDK. Report which states were exercised, gaps, and any deliberate overrides.

## Transfer check

For a hotel front desk, availability over several days calls for a room-by-date timeline. Reviewing today’s expected guests calls for an arrivals queue. In that queue, arrivals and departures change the view. Date and room type narrow it. A reservation opens its details. Check-in resolves an eligible reservation, so keep it visible and quiet per row. Prevent duplicate submissions for that reservation. On failure keep it reachable with recovery in context. A secondary action such as removing a room assignment can appear on focus and hover and remain available on touch. Preserve the guest's name and the list position as controls change.

This is an analogy to Macro's inbox and relationship flows. The hotel domain is an example, never a default screen.
