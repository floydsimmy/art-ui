# Choose the surface around the work

When the brief names a product but leaves the landing view open, write down the operator, the decision they make repeatedly, and the data relation they need to see. Choose a leading surface that makes that relation visible with realistic content. Name up to two credible candidates and state what each makes easy to scan. Skip this comparison when the user already specified the view.

| Question the surface answers | Candidate | Macro evidence |
| --- | --- | --- |
| What overlaps across resources and time? | Grouped timeline with a stable resource column, visible period and labeled statuses | `view database-timeline-view.tsx database`, `paths components/gantt` |
| Which spaces or stages have capacity, and what is already there? | Board or matrix grouped by resource or stage, with occupied and empty positions clearly distinguished | `view database-board-view.tsx database`, `paths components/kanban` |
| What should I handle next, and which fields help me decide? | Queue or table with meaningful ordering and quiet per-record actions | `view database-table-view.tsx database`, `uses Button notifications-inbox` |
| Where are the gaps or conflicts in a shared schedule? | Calendar with period navigation and meaningful day, week or month views | `feature calendar`, `component "Calendar view tabs"` |

The table records useful analogies. The target domain decides which view to use. A case-management queue can be the right home for a reviewer. A dispatch supervisor who needs to spot truck and time conflicts benefits from a resource timeline. If both views serve named tasks, keep them on the same records and preserve their filters and selection where meaningful. Groupings must represent real relationships in the workflow.

## Compose and review the landing state

- Let the main surface use the available area on first entry. Open a detail on selection, an explicit route or a task that requires a persistent selection. Before reserving width for a permanent panel, check whether the operator actually compares both surfaces at once.
- Give the collection one header. Put the title or breadcrumb and applicable view navigation in the leading group. Place filters, view options, creation and search in order in the trailing group. Use the active filters and compact controls to retain context when width changes. Summaries earn space when they change an action or show context the work surface cannot express by itself.
- Make status legible in text and use color consistently. Keep axes, row headings and current-period markers close to the data they explain. Check that an empty space or a free resource is visibly distinct from an item still loading.
- Build the main surface with realistic density before adding surrounding controls. Check the initial screen and one selected state with the same data. Identify where the user starts, what they can infer at a glance and what the first useful action does. Move or remove repeated headings, summaries and controls that interrupt that path.
- On phone and in a narrow desktop pane, prioritize the same decision. Reduce the visible date range, expose filters through one control, or offer an alternate view when that preserves the task. Test changing width with a record open. Preserve the selection, draft, filter values and position when returning.

[Macro collection panes](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/view-shell/CollectionPanes.tsx) · [Macro header rules](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/.agents/rules/web/design-system.md#L24)

## Use the optional workspace styles

Import `art-ui/styles.css` and `art-ui/workspace.css`. Use these attributes for an inline record on wide panes and a replace-on-open record at 720px or less. The breakpoint follows Macro’s default narrow pane threshold. Macro supports other detail placements, so choose this layout only when it matches the feature. Set `--art-record-width` on the workspace if its record needs a different preferred width. Give the container width through the host layout.

```html
<div data-art-ui="light">
  <section data-art-workspace aria-label="Dispatch">
    <div data-art-panes>
      <div data-art-collection>
        <header data-art-bar="collection">
          <div data-art-bar-group><h1>Dispatch</h1></div>
          <div data-art-bar-group><!-- View actions --></div>
        </header>
        <!-- Queue, board, calendar or timeline -->
      </div>
      <aside data-art-record aria-label="Assignment">
        <!-- Selected record and its Back or Close control -->
      </aside>
    </div>
  </section>
</div>
```

Add the boolean `data-art-record-open` attribute to the panes on selection and remove it on close. Keep both regions mounted. Scope the host’s record, draft and route state to the feature. On open, focus an appropriate title or control if the opener is hidden. On close, restore focus to the opener or a sensible list target if that item disappeared. If the collection has its own scroll container, retain its position around pane changes and verify it in the browser. Create only one scroll owner per visible pane. The stylesheet provides layout and visibility. Host code wires the record controls and manages navigation and focus.

[Macro view shell widths and placements](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/view-shell/view-shell-layout.ts)
