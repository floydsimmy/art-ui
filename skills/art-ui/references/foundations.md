# Macro visual reference

These measurements and materials describe the upstream capture. For new Art UI work, follow the project constraints and the scoped SDK theme. Use the legacy treatments below only when the requested appearance calls for them.

## Typography and space

Set interface copy in the system sans stack with Inter Variable and platform fallbacks. Use 14px/20px for normal UI and 15px/24px for reading at the standard 16px root. Preserve scaling with rem units. The interface scale starts with xs for labels and metadata, sm for controls, base for reading, lg for sections, xl for headings and 2xl for page titles. Make hierarchy through ink contrast first, size second, weight last. Keep essential content legible at small sizes. Use tabular numerals when values line up.

Group related elements through their parent's padding and gap. Use the surrounding layout to place the group. Avoid drawing a container around each part of a list. One shared column rhythm should align labels, values and actions across rows.

In a workspace sidebar, use 8px each for the outer gutter and row inset. Center a 16px glyph in a 20px slot, then leave 6px before the label. This puts the icon center 26px from the edge. Align trailing controls by center too. Desktop rows are 32px high with 2px between them, touch rows 44px. Separate sections by 24px and their labels from content by 4px. Reserve 48px for the title bar. [Sidebar measurements](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/view-shell/README.md)

[Type examples](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/ui/foundations/typography.docs.tsx) · [Measurements and fonts](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/index.css) · [Composition rules](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/.agents/rules/web/design-system.md)

## Color and depth

Resolve content through named ink roles. Use primary ink for the object, muted for explanation, subtle for auxiliary metadata and placeholder only for hints. Use success, warning and failure for state and add an accessible text cue. In the standard themes the action accent is blue. The primary action uses the inverse neutral pair. The older dialog paragraph in the agent guide describes an accent primary. The button implementation, current design reference and theme variables agree on the neutral pair.

Use the surrounding surface to choose depth. Depth 0 is the page. A well borrows the preceding step with a floor at 0. Raising an element advances one step up to 4. An explicit depth wins. A menu starts at 2 without an owner. Pass the owner's depth through portals and increment it for each submenu. Keep stacking order independent of depth. More than three visible steps become difficult to distinguish.

| Context | Treatment |
| --- | --- |
| Desktop control | Shared raised frame where specified. A grouped action uses one frame around flat segments. |
| View switch | Flat rounded track and inset selected pill. Preserve local exceptions for a running composer or wrapping form options. |
| Single-line input | Desktop pill. Standard touch inputs have rounded corners and a smaller inset. Touch field-size input retains the pill. |
| Menu, popover or floating tool panel | Menu material with the inherited layer. Preserve the edge in dark mode. |
| Dialog | Elevated dialog surface, 24px radius. The dialog owns its focus, padding and backing layer. |
| Page, message or document card | Raised composer material. Card primary task uses secondary emphasis, utilities ghost. |
| Agent tool or approval card inside a chat or dialog | Filled surface at depth 3. A necessary embedded block uses filled material one step higher. |
| Board | Inset lanes, surface cards and previews retaining the source's resolved colors. |
| Notice | Own toast surface, status icon aligned with title, details and actions aligned under the title. |

A light control uses a subtle full edge on near-white content. Dark compact controls use a thinner edge and a faint highlight. Keep canonical shadows with the material that owns them. Preserve mobile glass framing on the touch surfaces where it belongs. Never generate a universal radius, elevation or border policy from a single screenshot.

[Theme colors](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/ui/foundations/colors.docs.tsx) · [Layering](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/ui/foundations/surfaces.docs.tsx) · [Materials](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/docs/agent-guide/ui-conventions.md#canonical-desktop-surfaces) · [Input shapes](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/ui/components/Input.tsx) · [Cards](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/ui/components/Card.docs.tsx)

## Controls and glyphs

Use the shared minimum heights 24, 28, 32, 40 and 48px. Let long labels grow naturally. Icon-only controls occupy a square. Give touch buttons at least 36px in both dimensions. Use the specialized 40px chrome and 44px row sizes for their respective purposes.

Use one glyph per action across a menu, context menu and phone. Keep the normal icon ink until an active state requires emphasis. Macro's regular glyphs sit on a 24-unit grid with an optical footprint near 18–19 units and rounded terminals. Account for overshoot on circles and diagonals. Strokes are 2 units in dark and 1.7 in light, with 2.3 and 2 for stronger entity symbols. Use currentColor and preserve silhouette across active states. Use a static glyph without hover motion. Keep accessible names independent of icon geometry.

[Control anatomy](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/ui/foundations/controls.docs.tsx) · [Sizes](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/ui/utils/control-sizes.ts) · [Icon system](https://github.com/macro-inc/macro/blob/8d27174a725df4d697d1ea607f7533f270637d39/apps/web/src/components/icon/system/README.md)
