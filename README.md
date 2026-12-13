# Art UI

Art UI pairs an agent skill with framework-independent design foundations. The skill teaches how to apply [Macro's frontend conventions](https://github.com/macro-inc/macro/tree/8d27174a725df4d697d1ea607f7533f270637d39/apps/web) to a familiar workflow or a new concept. The package supplies theme data, scoped CSS, action roles and [UI SDK](https://github.com/vercel-labs/ui) behaviors.

## What the capture covers

The 0.2.0 reference pins [Macro 8d27174a72](https://github.com/macro-inc/macro/tree/8d27174a725df4d697d1ea607f7533f270637d39). It contains all 4,287 TSX files and 44 CSS files under `apps/web/src`, including tests and gallery files. The skill reads a single source record by byte range so a lookup can stay small.

| Evidence | Coverage |
| --- | --- |
| Gallery | 55 pages, 189 examples and their source locations |
| Shared web UI | 68 implementation TSX files, 244 barrel exports including types and utilities |
| Design foundations | 13 theme presets, 522 system SVGs, 731 variables and at-rules from the main stylesheet |
| Workflows | 124 feature directories, direct JSX usage, view structure, guide headings, relevant checks and source paths |
| Source index | 14,950 pinned files, including 4,890 with offline source. Other indexed files require a checkout or explicit GitHub lookup. |

This is a source capture. It does not establish visual equivalence across all screens. The source index excludes generated clients, native wrappers and binary media. The reference SVG set covers the system icon directory. Marketing and package paths are searchable separately. Feature counts describe static occurrences and include preview code. No backend or account is required for the bundled evidence.

## Use the skill

From a local checkout, place [skills/art-ui](skills/art-ui/SKILL.md) in your agent's skills directory. For Codex on macOS or Linux, run these commands from the repo root.

```sh
mkdir -p ~/.codex/skills
ln -s "$PWD/skills/art-ui" ~/.codex/skills/art-ui
```

In a new chat, try this request.

> Use $art-ui to design a supplier invoice queue. Managers can approve invoices. Auditors can only read them. Show how the workflow handles a narrow pane, a phone and a failed approval.

The skill includes [interaction patterns](skills/art-ui/references/patterns.md) and an [offline lookup guide](skills/art-ui/references/lookup.md). To inspect a decision row from the repository root, run the following commands.

```sh
node skills/art-ui/scripts/lookup.mjs summary
node skills/art-ui/scripts/lookup.mjs component Button
node skills/art-ui/scripts/lookup.mjs uses Button notifications-inbox
node skills/art-ui/scripts/lookup.mjs source apps/web/src/features/notifications-inbox/components/row-action-buttons.tsx 28 43
```

## Use the library

With Node 24 installed, install Art UI from GitHub.

```sh
npm install git+https://github.com/floydsimmy/art-ui.git
```

```ts
import "art-ui/styles.css";
import { actionAttributes, layerDepth, themeVariables } from "art-ui";
import { viewSwitch } from "art-ui/behaviors";

const scope = document.querySelector("main")!;
scope.setAttribute("data-art-ui", "light");
const launcher = scope.querySelector("button")!;
for (const [key, value] of Object.entries(actionAttributes("launcher"))) {
  launcher.setAttribute(key, value);
}

const menuDepth = layerDepth(2);
const views = viewSwitch({ id: "reservations-view", defaultValue: "arrivals" });
// The host owns the primitive's lifetime.
views.destroy();
```

Use the SDK's renderer in the consuming app. Its button, input, segmented control, checkbox, radio and switch parts receive scoped styles. Other exported behaviors are headless. Art UI ships no framework adapter. See [integration and roles](skills/art-ui/references/integration.md) for the APIs and slot conventions.

The optional `art-ui/workspace.css` entry provides grouped headers and pane-width responsive collection and record layout. The [workspace guide](skills/art-ui/references/workspace.md) shows how to choose and compose a work surface before using those styles.

### Import only the evidence you use

```ts
import { catalog } from "art-ui/catalog";
import { foundations } from "art-ui/foundations";
import { systemIcons } from "art-ui/icons";
import { themePresets, presetVariables } from "art-ui/themes";

const picker = catalog.gallery.find(page => page.name === "DatePicker");
const menuMotion = foundations.filter(entry => entry.name === "--animate-menu-open");
const check = systemIcons["regular/check"];
const preset = themePresets.find(item => item.name === "Paper")!;
scope.dataset.artUi = preset.mode;
scope.dataset.artPreset = preset.name;
const palette = presetVariables(preset.name);
```

The default package entry does not load the catalog or icon set. The stylesheet includes all presets. Keep the mode and preset together on the same root. The original variable names in `foundations` provide evidence for the design, while `presetVariables` returns scoped CSS names ready to apply.

### Customize a single workspace

Choose `data-art-ui="light"` or `data-art-ui="dark"` on a root. Without overrides it uses the Macro defaults. Apply preferences to the chosen root, including any independently mounted portal host.

```ts
const variables = themeVariables("light", { accent: "#166534" });
for (const [key, value] of Object.entries(variables)) {
  scope.style.setProperty(key, value);
}
scope.style.setProperty("--art-field-radius", "10px");
```

To return to stylesheet defaults, remove the inline variables. If you change modes while using an inline theme, apply the new mode's variables together with the matching root attribute. A role can also be remapped per call with `actionAttributes("launcher", "md", { launcher: "primary" })`.

## Development

Rebuild or check the snapshot against a local copy of [Macro](https://github.com/macro-inc/macro). Use Node 24 and run `npm ci` first. The capture reads Git objects at `macroRevision` in `src/index.ts`. Working tree changes do not participate. Only refresh the pin after reviewing the upstream changes, including the theme code executed during extraction. Regenerate, review coverage and notices, update the skill references and exercise changed interactions.

```sh
npm run capture -- /path/to/macro --verify
npm run capture -- /path/to/macro
```

The first command compares the checked-in data byte for byte. The second rewrites the generated files. No checkout or external download is required to build from the checked-in data after installing dependencies.

Run `npm ci` and `npm run check` with Google Chrome installed. The browser test uses the official UI SDK web renderer as a development fixture. It exercises names, agent actions, keyboard direction, pending state, theme isolation and touch. The package entry points are ESM with TypeScript declarations. [Source provenance](NOTICE.md) · [Version control](git.MD)

## License

Art UI’s original code, documentation and agent skill are licensed under the [GNU Affero General Public License version 3 only](LICENSE.txt) (`AGPL-3.0-only`). See the [source notices](NOTICE.md) and [skill notices](skills/art-ui/NOTICE.md) for Macro and third-party materials.
