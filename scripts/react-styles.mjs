import postcss from "postcss";
import { readFile, writeFile } from "node:fs/promises";
import { controlHeights } from "../dist/index.js";

const css = postcss.parse(await readFile(new URL(import.meta.resolve("@ui-sdk/core/web.css")), "utf8"));
const scope = "[data-art-react]";
css.walkRules((rule) => {
  for (let parent = rule.parent; parent; parent = parent.parent) {
    if (parent.type === "rule" || parent.name === "keyframes") return;
  }
  rule.selectors = rule.selectors.map((selector) =>
    selector === ":where(:root, :host)" ? scope : ":where(" + scope + ") " + selector,
  );
});
css.walkDecls((decl) => {
  if (decl.prop === "font-weight" && Number(decl.value) > 500) decl.value = "500";
  if (decl.prop === "border-radius" && !["0", "inherit"].includes(decl.value))
    decl.value = "var(--ui-radius)";
  if (decl.prop === "box-shadow") {
    if (decl.value.includes("--ui-ring")) decl.before({ prop: "outline", value: "2px solid var(--ui-ring)" });
    decl.remove();
  }
  if (decl.prop === "--ui-shadow") decl.value = "none";
});
const sizes = Object.entries(controlHeights)
  .map(
    ([size, height]) =>
      scope + ' [data-slot="button"][data-art-size="' + size + '"] { height:' + height + "px; }",
  )
  .join("\n");
await writeFile(
  "dist/react.css",
  "/*! Adapted from @ui-sdk/core/web.css, Apache-2.0. See UI-SDK-LICENSE.txt */\n" +
    css.toString() +
    "\n@layer art-react {\n" +
    sizes +
    "\n" +
    (await readFile("src/react.css", "utf8")) +
    "\n}\n",
);
