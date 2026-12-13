# Art UI SDK

Build React 19 and Next.js interfaces with 77 documented component families, headless behaviors, scoped themes and opt-in agent controls. The offline skill preserves the original Macro design reference.

## Start locally

Use Node 24. From the repository root, run the following commands.

```sh
npm ci
npm run gallery
```

Open [the interactive gallery](http://127.0.0.1:4173). Filter by name, try a component, switch modes and copy the runnable TSX. **Inspect page actions** shows the live agent snapshot, including the gallery controls. The gallery runs locally and sends no data to a model.

To install the current checkout in another project, run `npm pack` in this repo and then `npm install /absolute/path/to/art-ui-1.1.0.tgz` in the app. The archive contains the runtime, declarations, design skill, agent definitions, source, notices and four reference datasets. Get the full skill and gallery from the repository. Git installs use the revision on the remote, so pin a commit containing the SDK.

## Design agents and cross-user duplicate checks

The Node-only `art-ui/design` entry creates new design directions. `art-ui/agent` operates controls in a mounted app. Normal component imports never start a service or contact a model.

After installing the package, run `npx art-ui-design install` once in the consuming project. This links the skill under `.agents/skills/art-ui` and installs four [Codex agent definitions](https://developers.openai.com/codex/subagents/) under `.codex/agents`. Conflicting files are preserved. The definitions persist between sessions. The host supplies model execution. Start a new agent session to discover the project profiles.

Use `$art-ui` with the actual brief and authorized material. The UX designer and content designer independently establish the decision and actual words. The art director explores three alternatives. An independent critic compares them and can send the set back for rework. A different exploration question encourages a fresh reading of the material. No prefilled screen is selected. Existing edits preserve their scope.

Use [the design workflow](skills/art-ui/references/original-design.md) with Node 24.12 or newer. The CLI retains abstract structures, a short lesson, feedback, status and receipt for each project across sessions. Run `npx art-ui-design history` in the same working directory. Keep private content out of the abstract fields. ART_UI_STATE_DIR defaults to ~/.local/state/art-ui. A draft is internal until the registry accepts the rendered output.

### Enforce uniqueness in a product

Run [one shared registry](deploy/registry.md) for **all** users. Set ART_UI_REGISTRY_URL and ART_UI_REGISTRY_TOKEN on the trusted build worker. The following TypeScript sketch uses application-supplied model and rendering adapters.

```ts
import { captureDesign, createDesignStudio } from "art-ui/design";

const studio = createDesignStudio({ projectRoot });
try {
  const approved = await studio.build(
    brief,
    async ({ role, instructions, input }) =>
      model.runJSON({ role, instructions, input }),
    async draft => {
      await stagePrivately(draft);
      return captureDesign(page, async () => {
        await page.goto(stagedUrl);
        await page.getByTestId("ready").waitFor();
      });
    },
  );
  await deliverStagedBuild(approved.id, approved.receipt);
} finally {
  studio.close();
}
```

The host implements the model, staging, readiness signal and delivery. Return parsed JSON from each role as specified in its instructions. Keep the worker separate from generated code. The SDK checks the proposed structure before rendering, then atomically compares the structure and both real screenshots before returning a receipt. An error must stop delivery. A duplicate is a failed attempt. Start over with a different idea, preserving the recorded rejection. The low-level `generate`, `record` and `preflight` methods produce only drafts.

## React and Next.js

Import `art-ui/react.css` once in the app entry or Next.js root layout. In the App Router, put event handlers and state in a client component.

```tsx
"use client";

import { useState } from "react";
import { ArtProvider, Button, Field, Input } from "art-ui/react";

export default function Company() {
  const [company, setCompany] = useState("");
  const [saved, setSaved] = useState("");
  return (
    <ArtProvider theme="light">
      <Field label="Company name">
        <Input value={company} onValueChange={setCompany} />
      </Field>
      <Button variant="primary" disabled={!company.trim()} onClick={() => setSaved(company)}>
        Save
      </Button>
      <output>{saved}</output>
    </ArtProvider>
  );
}
```

Each gallery name also has a kebab-case entry, such as `art-ui/react/button`, `art-ui/react/input-otp` and `art-ui/react/message-scroller`. Use named imports. Compound controls export their parts together. Supply a stable label, use `defaultValue` for initial state or `value` with `onValueChange` for controlled state. Return promises from button actions to prevent duplicate presses.

### Customize a scope

Set `theme` to `light` or `dark`, `dir` to `rtl` or `ltr`, and pass overrides through `tokens`, for example `tokens={{ primary: "#262626", "primary-foreground": "#fff" }}`. Nested providers inherit explicit overrides. Use `ArtPortal` with a mounted `container` element to carry these settings outside the root. For custom glyphs pass your own solid Hugeicons data to `Icon` through its `icon` prop. Label the button and hide decorative icons from assistive technology. The solid icon pack is not bundled.

### Agents and chat

```ts
import { createAgent } from "art-ui/agent";

// Create before mounting the app in the browser.
const agent = createAgent();
// After mount, inspect labels and allowed actions before acting.
const controls = agent.snapshot();
const result = await agent.act({ steps: [
  { ref: "Company name", action: "setValue", args: ["Arcustech"] }
] });
```

Keep snapshots local unless the application explicitly permits sharing. The agent sees SDK-registered controls. Native elements and static content have no automatic agent actions. Enforce permissions in the application and on its server.

Append streamed text to `Message` children inside `MessageScroller`. Pass the current status to `Trace` on every render. The host handles `onDecision` and `onRetry`, then updates status. `Questionnaire` keeps the selection if `onAnswer` rejects. Pass trusted attachment URLs only. `Sonner` is an alias for the SDK toast region, and `Chart` renders labeled horizontal bars with nonnegative values.

### Migrate from 0.2

Keep existing headless imports and styles in place. Add the React stylesheet and a provider around each migrated view. Replace a control and its manual behavior binding together. The React renderer owns its lifecycle. Keep the legacy `data-art-ui` and React scopes separate where their slot styles overlap. The 13 original Macro presets remain available through the framework-independent API.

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

## Use the framework-independent API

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

Use the SDK's renderer in the consuming app. Its button, input, segmented control, checkbox, radio and switch parts receive scoped styles. Other exported behaviors are headless. React consumers can instead use the styled entry above. See [integration and roles](skills/art-ui/references/integration.md) for the APIs and slot conventions.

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
