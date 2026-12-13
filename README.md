# Art UI

Art UI pairs an agent skill with framework-independent design foundations. The skill teaches how to apply [Macro's frontend conventions](https://github.com/macro-inc/macro/tree/8d27174a725df4d697d1ea607f7533f270637d39/apps/web) to a familiar workflow or a new concept. The package supplies theme data, scoped CSS, action roles and [UI SDK](https://github.com/vercel-labs/ui) behaviors.

## Use the skill

From a private checkout, place [skills/art-ui](skills/art-ui/SKILL.md) in your agent's skills directory. For Codex on macOS or Linux, run these commands from the repo root.

```sh
mkdir -p ~/.codex/skills
ln -s "$PWD/skills/art-ui" ~/.codex/skills/art-ui
```

In a new chat, try this request.

> Use $art-ui to design a supplier invoice queue. Managers can approve invoices. Auditors can only read them. Show how the workflow handles a narrow pane, a phone and a failed approval.

The skill points to the design sources, documents exceptions and includes an example of transferring a pattern to a new domain. Its references travel with the skill.

## Use the library

With Git access to this private repository and Node 24, install from Git.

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

Use the SDK's renderer in the consuming app. Its button, input and segmented control parts receive the scoped styles. Other exported behaviors are headless. Art UI ships no framework adapter. See [integration and roles](skills/art-ui/references/integration.md) for the APIs and slot conventions.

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

Run `npm ci` and `npm run check` with Google Chrome installed. The browser test uses the official UI SDK web renderer as a development fixture. It exercises names, agent actions, keyboard direction, pending state, theme isolation and touch. The package entry points are ESM with TypeScript declarations. [Source provenance](NOTICE.md) · [Version control](git.MD)
