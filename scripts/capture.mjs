import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { parse as css } from "postcss";
import { parse as yaml } from "yaml";
import { inspect, publicExports } from "./inspect-ui.mjs";
import { readSource, themePresets, revision, web, ui } from "./macro-source.mjs";

const verify = process.argv.includes("--verify");
if (!process.argv[2] || process.argv[2].startsWith("--")) throw Error("Supply a Macro Git checkout");
const { files, sources } = readSource(process.argv[2]);
const presets = await themePresets(sources);
const views = [];
const gallery = [];
const demos = [];
const icons = {};
const styles = [];
const rules = [];
const guides = [];
const offline = [];
const featureNames = new Set();
const publicApi = publicExports(sources.get(ui + "index.ts"));
const iconRoot = web + "components/icon/system/";

let byteOffset = 0;
for (const file of files) {
  const { path } = file;
  const text = sources.get(path);
  if ((path.startsWith(web + "components/") && !path.endsWith(".svg")) ||
      path.startsWith(web + "features/theme/") ||
      path.startsWith(".agents/rules/web/") || path.startsWith("rules/ast-grep/") ||
      (path.startsWith(web) && /\.(tsx|md|css)$/.test(path)) ||
      path.startsWith(web + "features/notifications-inbox/") ||
      path.startsWith("docs/agent-guide/") || path.endsWith(".docs.tsx") ||
      /^apps\/web\/docs\/(design-system-reference|mobile-ui-patterns|ios-webkit-gotchas)\.md$/.test(path)) {
    const record = { path, text };
    offline.push(record);
    file.offset = byteOffset;
    file.bytes = Buffer.byteLength(JSON.stringify(record));
    byteOffset += file.bytes + 1;
  }
  const feature = path.startsWith(web + "features/") ? path.split("/")[4] : undefined;
  if (feature) featureNames.add(feature);

  if (path.startsWith(iconRoot) && path.endsWith(".svg")) {
    const name = path.slice(iconRoot.length, -4);
    if (/<script|<foreignObject|\son\w+=|(?:href|src)=["'](?!#)/i.test(text)) {
      throw Error("Unexpected active content in " + path);
    }
    icons[name] = text;
  }

  if (path.endsWith(".tsx")) {
    const { doc, ...view } = inspect(path, text);
    if (doc) {
      for (const demo of doc.demos) {
        demos.push({ page: doc.name, id: demo.id, code: demo.code });
        delete demo.code;
      }
      gallery.push(doc);
    }
    if (!/\.(test|spec|docs|stories|e2e)\.tsx$/.test(path) && !/\/(tests?|__tests__|browser-test)\//.test(path)) {
      views.push(view);
    }
  }

  if (path.endsWith(".css")) {
    const root = css(text, { from: path });
    root.walk(node => {
      const context = [];
      for (let p = node.parent; p && p.type !== "root"; p = p.parent) {
        context.unshift(p.selector ?? ("@" + p.name + " " + p.params).trim());
      }
      if (node.type === "decl" && node.prop.startsWith("--")) {
        styles.push({ path, line: node.source.start.line, name: node.prop,
          context, value: node.value });
      } else if (node.type === "atrule" && /^(utility|custom-variant|keyframes|property)$/.test(node.name)) {
        styles.push({ path, line: node.source.start.line, name: "@" + node.name + " " + node.params,
          context, value: node.toString() });
      } else if (node.type === "rule" && node.parent.type !== "rule" && node.parent.name !== "keyframes") {
        styles.push({ path, line: node.source.start.line, name: node.selector, context, value: node.toString() });
      }
    });
  }

  if (path.startsWith("rules/ast-grep/")) {
    const { id, message, note, severity } = yaml(text);
    rules.push({ path, id, message, note, severity });
  }
  if (path.endsWith(".md")) {
    const headings = [];
    const lines = text.split("\n");
    for (const [i, line] of lines.entries()) {
      if (/^#{1,4} /.test(line)) headings.push({ line: i + 1, title: line.replace(/^#+ /, "") });
      if (path.startsWith(".agents/rules/web/") && /^- /.test(line)) {
        const block = [line.slice(2)];
        for (let n = i + 1; /^  \S/.test(lines[n] ?? ""); n++) block.push(lines[n].trim());
        const message = block.join(" ");
        rules.push({ path, line: i + 1, id: message.match(/FE-\d+/)?.[0], message });
      }
    }
    guides.push({ path, headings });
  }
}

const shared = views.filter(v => v.path.startsWith(ui));
const modules = shared.map(view => {
  const name = basename(view.path, ".tsx");
  const names = Object.keys(publicApi).filter(key =>
    publicApi[key].module + ".tsx" === view.path || publicApi[key].module + "/" + name + ".tsx" === view.path);
  const pages = gallery.filter(doc =>
    doc.path.replace(".docs.tsx", ".tsx") === view.path || doc.name === name ||
    doc.exports?.includes(name) || names.some(key => doc.exports?.includes(key)));
  const test = view.path.replace(".tsx", ".test.");
  return {
    name, path: view.path, exports: names, pages: pages.map(p => p.name),
    slots: view.slots, guidance: view.guidance, props: view.props, variants: view.variants,
    tests: [test + "ts", test + "tsx"].filter(file => sources.has(file)),
  };
});

const features = [...featureNames].sort().map(name => {
  const prefix = web + "features/" + name + "/";
  const members = views.filter(v => v.path.startsWith(prefix));
  const counts = new Map();
  for (const v of members) {
    for (const ref of Object.keys(v.uses)) counts.set(ref, (counts.get(ref) ?? 0) + 1);
  }
  return {
    name, path: prefix, views: members.length,
    mobile: members.filter(v => v.path.includes("/mobile/")).length,
    guides: guides.filter(g => g.path.startsWith(prefix)).map(g => g.path),
    uses: Object.fromEntries([...counts].sort((a, b) => b[1] - a[1])),
  };
});
const webFiles = files.filter(f => f.path.startsWith(web));
const counts = {
  gallery: gallery.length, demos: demos.length, modules: modules.length,
  publicExports: Object.keys(publicApi).length,
  features: features.length, webTsx: webFiles.filter(f => f.path.endsWith(".tsx")).length,
  webStylesheets: webFiles.filter(f => f.path.endsWith(".css")).length,
  systemIcons: Object.keys(icons).length, themes: presets.length,
  webRules: rules.filter(r => r.line).length, checks: rules.filter(r => !r.line).length,
  indexedFiles: files.length,
};
const output = "skills/art-ui/data/";
if (!verify) mkdirSync(output, { recursive: true });
const records = { files, views, styles, guides, rules, demos, offline };
const foundations = styles.filter(s => s.path === web + "index.css" && /^(--|@)/.test(s.name));
const objects = { catalog: { revision, counts, gallery, modules, publicApi, features }, presets, icons, foundations };
for (const [key, data] of Object.entries({ ...objects, ...records })) {
  const isRows = key in records;
  const path = output + key + (isRows ? ".jsonl" : ".json");
  const serialized = (isRows ? data.map(row => JSON.stringify(row)).join("\n") :
    JSON.stringify(data, null, 2)) + "\n";
  if (verify) {
    if (serialized !== readFileSync(path, "utf8")) throw Error("Capture drift in " + key);
  } else writeFileSync(path, serialized);
}
console.log({ revision, counts });
