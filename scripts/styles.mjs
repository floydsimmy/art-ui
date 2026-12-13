import { readFile, writeFile } from "node:fs/promises";
import { controlHeights } from "../dist/index.js";
import { presetVariables, themePresets } from "../dist/themes.js";

const blocks = ["@layer ui-sdk, art-ui;", "@layer art-ui {"];
for (const { name, mode } of themePresets) {
  const preset = name === "Macro Light" || name === "Macro Dark" ? "" : `[data-art-preset="${name}"]`;
  blocks.push(`[data-art-ui="${mode}"]${preset} {`, `  color-scheme: ${mode};`);
  for (const [key, value] of Object.entries(presetVariables(name))) {
    blocks.push(`  ${key}: ${value};`);
  }
  blocks.push("}");
}

for (let depth = 0; depth <= 4; depth++) {
  const selector = depth === 0 ? "[data-art-ui], " : "";
  blocks.push(`${selector}[data-art-depth="${depth}"] {
  --art-layer-surface: var(--art-surface-${depth});
  --art-layer-inset: var(--art-surface-${Math.max(0, depth - 1)});
  --art-surface: var(--art-layer-surface);
  --art-inset: var(--art-layer-inset);
}`);
}

for (const [size, height] of Object.entries(controlHeights)) {
  blocks.push(`[data-art-size="${size}"] { --art-height: ${height / 16}rem; }`);
}

blocks.push(await readFile("src/styles.css", "utf8"), await readFile("src/selection.css", "utf8"), "}");
await writeFile("dist/styles.css", blocks.join("\n") + "\n");
await writeFile("dist/workspace.css", await readFile("src/workspace.css", "utf8"));
