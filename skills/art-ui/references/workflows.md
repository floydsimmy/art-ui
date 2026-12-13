# How Macro composes a workspace

Follow the user's task from entry to completion. Pick the closest existing workflow, identify which decisions transfer, and check the less common states before shaping the screen. The links below pin the source revision used for these decisions.

## Layout follows the work

A collection supports finding, narrowing, opening and creating items. Give the collection a single header. Place its title or path and view switcher on the left. On the right, order any applicable filters, view settings, creation and search. Omit absent roles and empty groups. Active filter chips may sit below. Drive has a dedicated filter and Ask AI row, a local exception. A detail uses entity actions, sharing, navigation and the detail toggle in that order. Keep 8px between related groups. Match controls within the bar, 32px for collection headers and 28px for detail headers.

Use the pane's available width. In a split header at 600px or below, New keeps its icon, accessible name, menu indication if applicable, and desktop tooltip. An open search field may shrink to 96px. Preserve its close control. As space runs out, use icon-only options and then a menu or touch drawer. Keep navigation separate from grouped actions. Use a single frame around the segments of a split action.

On narrow desktop, preserve the user's docked navigation preference. Normal navigation becomes a dismissible overlay. When the sidebar is itself a collection, the list and the open item take turns occupying the pane. Back returns to the owning list. A detail view never guesses the destination from its own tab history. Reserve stable space while content loads, including during transitions.

[Pane behavior and keyboard scope](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/docs/agent-guide/ui-conventions.md#top-bars) · [Shell ownership](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/app/AGENTS.md) · [Header exceptions](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/docs/design-system-reference.md#bars-and-headers)

## Assign controls by intent

| Intent | Macro pattern | Behavior to preserve |
| --- | --- | --- |
| Switch among a few views or presets | Tabs | Flat joined desktop track, inset selection and one visual state. Choose the touch treatment deliberately. |
| Manage panels that can be added or renamed | TabSelector | Synchronize selection, panel identity and focus through changes. |
| Navigate to a URL | Anchor | Preserve native link behavior. |
| Toggle a value | Button with pressed state | A changing command label such as Mute and Unmute already describes the action. Use expanded state for a disclosure. |
| Pick independent options / one option / apply a setting immediately | Checkbox / RadioGroup / ToggleSwitch | Retain native form submission, labels, controlled and uncontrolled state, and keyboard operation. |
| Enter text | Input or InputGroup with addons | Keep field semantics on the input. An action inside the group receives its own interaction. |
| Choose multiple short values | ChipCombobox | Keep each item individually addressable. Recipients use their specialized selector. |
| Execute the main task | Primary button | Solid neutral with reversed ink. Accent is a deliberate theme-colored variant. |
| Open the shared creation launcher | Raised secondary | Preserve the shared launcher treatment even when it is the only creation control. |
| Send a message | Flat primary SendButton | Preserve its circular silhouette. |
| Dismiss or go back | Ghost button | Give icon-only controls accessible names. Show a single hint for a collapsed label or shortcut on desktop. |

On desktop, pane shortcuts for top-bar tabs apply only in the active pane when its keyboard context permits them. Editors, text fields, ordinary controls, open menus and other panes retain their keyboard behavior. Do not bind Tab or digits globally.

[Control roles](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/docs/design-system-reference.md#control-roles-fe-60) · [Primitive contracts](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/.agents/rules/web/ui-primitives.md) · [Button implementation](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/ui/components/Button.tsx)

## Lists, selection and actions

Use the task to decide which actions stay visible. A decision that resolves a request belongs beside the request as a quiet, visible action. In a dense relationship list, reveal secondary removal on pointer hover and keyboard focus and keep it available on touch. Permission determines whether removal exists. Keep the row target and removal independent. Reserve stable geometry as controls appear. A right-edge fade can obscure the end of long text without moving the row. In the property panel, pin and add stay visible and pin icons line up even across rows with different capabilities.

For a multiselect filter, clicking the row or check toggles that value while the menu stays open. Space toggles, Enter adds and dismisses, Shift+Enter or Only replaces just that group's selection and keeps the menu open. A normal toggle preserves other hidden selections. Only clears hidden selections in that group too. Keep focus in a searchable menu's field while navigating results.

A selection toolbar belongs to its list. Include a count, actions and a way to clear it. When closing from inside the toolbar, return keyboard control to the highlighted list row. When focus has moved elsewhere, leave it there.

[Task relationships](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/features/property/views/task-status-blockers.tsx) · [Inbox actions](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/features/notifications-inbox/components/row-action-buttons.tsx) · [Filters](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/docs/agent-guide/ui-conventions.md#multiselect-dropdowns) · [Selection focus](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/docs/agent-guide/ui-conventions.md#list-selection-toolbar)

## Data and recovery

- On first load, reserve the final content geometry immediately. Use one labeled busy region per skeleton, with decorative children. Delay its visible fill by 150ms except for route frames with real chrome. A second skeleton that follows a visible one within 100ms appears immediately. Under reduced motion use a static fill. Keep already rendered navigation usable.
- Distinguish no selection, an empty collection, no matches and failure. Preserve cached content on refresh errors. Append loading rows during pagination. Give a failed initial read a retry at the point of failure.
- A pending decision disables competing actions on that row. Preserve the action's name and signal busy state. On definite failure retain the request for retry. A committed decision and subsequent list cleanup are separate outcomes. Keep unrelated rows usable.
- For a new workflow where a retry could duplicate an operation, distinguish a rejection from a lost response. If the outcome is unknown, reconcile the record with its authoritative source before exposing another attempt. Share pending state across all views of that record. This is guidance for adapting the pattern to a new domain.
- Use determinate progress for measurable transfers. Streaming output gets a working indicator. A permission request should expose the proposed effect and inline choices.
- A visible result usually supplies its own feedback. Use a notice for an off-screen outcome, an error, or an actionable Undo or Open. Desktop notices can close explicitly, phone notices swipe away.

[UI states](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/.agents/rules/web/ui.md) · [Loading](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/docs/design-system-reference.md#loading-states-fe-68) · [Decision tests](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/features/notifications-inbox/primitives/row-actions.test.ts) · [Notices](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/docs/design-system-reference.md#toasts)

## Touch and accessibility

Treat touch capability and phone width separately. A touch tablet may have several panes. A phone has one. Share data, state transitions and permissions across views. Put mobile actions in the mobile view deliberately. Give a touch row 44px and a chrome action 40px with a 24px glyph. Ink conveys mobile selection. Reserve accent for attention.

Use a short dropdown for simple choices and a searchable picker sheet for longer ones. Give a phone drawer a handle, a single level and backdrop dismissal. Close transient layers on navigation. Let the top layer handle Escape or Android Back. Dialog initial focus goes to the first intended tabbable control. Verify focus on reopen and return.

Reserve safe areas once. Floating controls stay inside the owning pane. Measure the available viewport with the virtual keyboard present. Preserve editor identity and selection through layout changes. Focus a field in response to user intent. Enter inserts a newline in a touch composer. Make every essential desktop hover operation available by keyboard and touch.

[Mobile rules](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/.agents/rules/web/mobile.md) · [Touch examples and verification](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/docs/mobile-ui-patterns.md)
