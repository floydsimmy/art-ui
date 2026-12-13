import { readFile, writeFile } from "node:fs/promises";
import { controlHeights, palettes, themeVariables } from "../dist/index.js";

const blocks = ["@layer ui-sdk, art-ui;", "@layer art-ui {"];
for (const theme of Object.keys(palettes)) {
  blocks.push(`[data-art-ui="${theme}"] {`, `  color-scheme: ${theme};`);
  for (const [key, value] of Object.entries(themeVariables(theme))) {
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

blocks.push(await readFile("src/styles.css", "utf8"), "}");
await writeFile("dist/styles.css", blocks.join("\n") + "\n");
