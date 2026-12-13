import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { catalog } from "art-ui/catalog";
import { foundations } from "art-ui/foundations";
import { macroRevision, themeVariables } from "art-ui";
import { systemIcons } from "art-ui/icons";
import { themePresets, presetVariables } from "art-ui/themes";

const skill = new URL("../skills/art-ui/", import.meta.url);
const rows = key => readFileSync(new URL("data/" + key + ".jsonl", skill), "utf8")
  .trimEnd().split("\n").map(line => JSON.parse(line));
const lookup = (...args) => JSON.parse(execFileSync(process.execPath, [
  fileURLToPath(new URL("scripts/lookup.mjs", skill)), ...args,
], { cwd: new URL("..", skill), stdio: "pipe", env: {} }));

test("all documented examples and shared source files resolve at the approved revision", () => {
  assert.equal(catalog.revision, macroRevision);
  assert.equal(catalog.gallery.length, 55);
  assert.equal(catalog.features.length, 124);
  assert.equal(Object.keys(catalog.publicApi).length, 244);
  const files = new Map(rows("files").map(f => [f.path, f.hash]));
  const sources = new Map(rows("offline").map(f => [f.path, f.text]));
  const web = [...files.keys()].filter(path => path.startsWith("apps/web/src/"));
  assert.equal(web.filter(path => path.endsWith(".tsx")).length, 4287);
  assert.equal(web.filter(path => path.endsWith(".css")).length, 44);
  for (const path of web.filter(path => /\.(tsx|css)$/.test(path))) assert.ok(sources.has(path), path);
  const demos = new Map(rows("demos").map(d => [d.page + "/" + d.id, d.code]));
  assert.equal(demos.size, 189);
  for (const [path, text] of sources) {
    const hash = createHash("sha1").update("blob " + Buffer.byteLength(text) + "\0").update(text).digest("hex");
    assert.equal(hash, files.get(path), path);
  }
  for (const doc of catalog.gallery) {
    const source = sources.get(doc.path);
    for (const demo of doc.demos) {
      const key = doc.name + "/" + demo.id;
      assert.ok(demos.get(key)?.length && source.includes(demos.get(key)), key);
      demos.delete(key);
    }
  }
  assert.equal(demos.size, 0);
  for (const m of catalog.modules) assert.ok(sources.has(m.path), m.path);
  for (const record of Object.values(catalog.publicApi)) {
    assert.ok([".tsx", ".ts", "/index.ts"].some(suffix => sources.has(record.module + suffix)), record.module);
  }
  for (const key of ["styles", "views", "rules", "guides"]) {
    for (const item of rows(key)) assert.ok(files.has(item.path), item.path);
  }
});

test("foundation evidence retains theme overrides, media context and animation definitions", () => {
  const borders = foundations.filter(f => f.name === "--border-primary");
  assert.equal(borders.length, 2);
  assert.match(borders[1].context.join(" "), /data-theme-light='true'/);
  assert.notEqual(borders[1].value, borders[0].value);
  assert.equal(foundations.find(f => f.name === "--text-sm").value, "0.875rem");
  assert.match(foundations.find(f => f.name === "--animate-menu-open").value, /120ms/);
  assert.ok(foundations.some(f => f.name === "@keyframes menu-open"));
  assert.ok(lookup("styles", "skeleton-reveal", "apps/web/src/index.css").results
    .some(f => f.context.some(condition => condition.includes("prefers-reduced-motion"))));
});

test("a portable skill can trace a decision from a rule to a live use and the original source", () => {
  assert.ok(lookup("rules", "FE-68").results.some(r => r.message.includes("loaded height")));
  const button = lookup("component", "Button");
  assert.ok(button.implementations[0].variants.variant.includes("primary"));
  assert.ok(lookup("demo", "Button", "variants").code.includes("<Button"));
  assert.ok(lookup("component", "EntityComposer").implementations.length);
  const feature = lookup("feature", "notifications-inbox");
  const example = lookup("uses", "Button", feature.path).results.find(r => r.path.endsWith("/row-action-buttons.tsx"));
  assert.equal(lookup("view", example.path).uses.Button, example.line);
  const file = "apps/web/docs/design-system-reference.md";
  const heading = lookup("guides", "Loading states", file).results[0];
  assert.match(lookup("source", file, heading.line, heading.line).lines[0], /FE-68/);
  assert.throws(() => lookup("source", "../package.json"), /exact indexed path/);
  const implementation = lookup("source", example.path).lines.join("\n");
  assert.match(implementation, /disabled=\{props.pending !== undefined\}/);
  assert.match(implementation, /aria-busy=\{props.pending === action.kind\}/);
  const testFile = lookup("paths", "row-actions.test", "notifications-inbox").results[0];
  assert.ok(lookup("source", testFile).totalLines > 1);
  assert.throws(() => lookup("source", "apps/web/index.html"), /ART_UI_MACRO/);
  assert.throws(() => lookup("source", file, "2", "1"), /inclusive line range/);
});

test("presets preserve the original defaults and allow isolated, reversible overrides", () => {
  assert.equal(themePresets.length, 13);
  assert.throws(() => presetVariables("Unknown"), RangeError);
  for (const preset of themePresets) {
    const defaults = presetVariables(preset.name);
    if (["Macro Light", "Macro Dark"].includes(preset.name)) {
      for (const [key, value] of Object.entries(themeVariables(preset.mode))) assert.equal(defaults[key], value);
    }
    assert.ok(defaults["--art-task-status-completed"]);
    assert.equal(presetVariables(preset.name, { accent: "red" })["--art-accent"], "red");
    assert.deepEqual(presetVariables(preset.name), defaults);
  }
  assert.equal(Object.keys(systemIcons).length, 522);
  for (const icon of Object.values(systemIcons)) {
    assert.match(icon, /<svg\b/);
    assert.doesNotMatch(icon, /<script|<foreignObject|\son\w+=|(?:href|src)=["'](?!#)/i);
  }
});
