import { parse } from "@babel/parser";
import { basename, dirname, normalize } from "node:path/posix";
import { ui, web } from "./macro-source.mjs";

function docValue(node) {
  switch (node.type) {
    case "ObjectExpression":
      return Object.fromEntries(node.properties.filter(p => p.key?.name !== "render").map(p =>
        [p.key.name ?? p.key.value, docValue(p.value)]));
    case "ArrayExpression": return node.elements.map(docValue);
    case "StringLiteral":
    case "BooleanLiteral":
    case "NumericLiteral": return node.value;
    case "TemplateLiteral":
      if (!node.expressions.length) return node.quasis[0].value.cooked;
  }
  throw new Error("Unexpected metadata expression on line " + node.loc.start.line + ": " + node.type);
}

function bindings(path, declaration) {
  const source = declaration.source.value;
  const target = source.startsWith(".") ? normalize(dirname(path) + "/" + source) : source;
  const shared = target === "@ui" || target.startsWith("@ui/") || target.startsWith(ui)
    || target.startsWith("@app/components/ui") || target.startsWith("@components/ui");
  if (!shared || declaration.importKind === "type") return [];
  return declaration.specifiers.filter(s => s.importKind !== "type").map(s =>
    [s.local.name, s.imported?.name ?? basename(target)]);
}

function tags(node, visit) {
  if (!node?.type) return;
  visit(node);
  for (const [key, child] of Object.entries(node)) {
    if (key === "loc" || key.endsWith("Comments")) continue;
    if (Array.isArray(child)) {
      for (const item of child) tags(item, visit);
    } else if (child?.type) tags(child, visit);
  }
}

export function inspect(path, text) {
  const ast = parse(text, {
    sourceType: "module", plugins: ["typescript", "jsx", "decorators-legacy"], attachComment: false,
  });
  const body = ast.program.body;
  const imports = new Map(body.filter(n => n.type === "ImportDeclaration").flatMap(n => bindings(path, n)));
  const uses = new Map();
  const components = new Set();
  const slots = new Set();
  const variants = {};
  const props = {};
  const events = new Set();
  const classes = new Set();
  const styles = [];
  const source = node => text.slice(node.start, node.end);
  const isDoc = path.endsWith(".docs.tsx");
  const isShared = path.startsWith(web + "components/") || isDoc;
  tags(ast.program, node => {
    if (node.type === "JSXOpeningElement") {
      const name = source(node.name);
      const [root, ...parts] = name.split(".");
      if (/^[A-Z]/.test(root)) components.add(name);
      if (imports.has(root)) {
        const key = [imports.get(root), ...parts].join(".");
        if (!uses.has(key)) uses.set(key, node.loc.start.line);
      }
      for (const attr of node.attributes) {
        if (attr.type !== "JSXAttribute") continue;
        const key = source(attr.name);
        if (key === "data-slot" && attr.value?.type === "StringLiteral") slots.add(attr.value.value);
        if (/^(on[A-Z]|aria-|use:|role$)/.test(key)) events.add(key);
        if (key === "class" || key === "classList") {
          if (isShared && attr.value) styles.push([attr.loc.start.line, source(attr.value)]);
        }
      }
    }
    if (node.type === "StringLiteral" && /(?:^|\s)(?:[a-z-]+:)*(?:bg-|text-|rounded|border-|gap-|[pm][ltrbxy]?-\d|h-\d|w-\d|size-\d|transition-|duration-|animate-|grid-cols-)/.test(node.value)) {
      if (node.value.length < 1200) classes.add(node.value);
    }
    if (!isShared) return;
    if (node.type === "CallExpression" && node.callee.name === "createVariants") {
      const axes = node.arguments[1]?.properties ?? [];
      for (const axis of axes) {
        if (axis.type === "ObjectProperty") variants[axis.key.name ?? axis.key.value] = source(axis.value);
      }
    }
    if ((node.type === "TSTypeAliasDeclaration" || node.type === "TSInterfaceDeclaration") &&
        /Props$|Size$|Variant$|Options$/.test(node.id.name)) props[node.id.name] = source(node);
  });

  const guidance = [];
  for (const comment of ast.comments) {
    const lines = comment.value.replace(/^\s*\* ?/gm, "").split("\n");
    let current;
    for (const line of lines) {
      const match = line.match(/^\s*@(do|dont)\s+(.+)/);
      if (match) {
        current = { kind: match[1], text: match[2].trim(), line: comment.loc.start.line };
        guidance.push(current);
      } else if (!line.trim() || line.trim().startsWith("@")) {
        current = undefined;
      } else if (current) current.text += " " + line.trim();
    }
  }
  let doc;
  if (isDoc) {
    const call = body.find(n => n.type === "ExportDefaultDeclaration")?.declaration;
    if (call?.callee?.name !== "defineDoc") throw Error("Unknown documentation format " + path);
    doc = docValue(call.arguments[0]);
    doc.path = path;
    doc.imports = body.filter(n => n.type === "ImportDeclaration").map(n => n.source.value);
    for (const [index, demo] of doc.demos.entries()) {
      const declaration = call.arguments[0].properties.find(p => p.key.name === "demos").value.elements[index];
      const render = declaration.properties.find(p => p.key.name === "render");
      const fn = body.find(n => n.id?.name === render?.value?.name && n.type === "FunctionDeclaration");
      const marker = text.indexOf("// #region demo:" + demo.id + "\n");
      const end = text.indexOf("// #endregion", marker);
      if (marker >= 0 && end >= 0) {
        demo.line = text.slice(0, marker).split("\n").length;
        demo.code = text.slice(text.indexOf("\n", marker) + 1, end).trim();
      } else {
        demo.line = (fn ?? declaration).loc.start.line;
        demo.code = source(fn ?? declaration);
      }
    }
  }
  return { path, doc, uses: Object.fromEntries(uses), components: [...components], slots: [...slots],
    events: [...events], guidance, props, variants, classes: [...classes], styles };
}

export function publicExports(text) {
  const ast = parse(text, { sourceType: "module", plugins: ["typescript"] });
  const exports = {};
  for (const decl of ast.program.body) {
    if (decl.type !== "ExportNamedDeclaration") throw Error("Unrecognized public UI export");
    for (const specifier of decl.specifiers) {
      exports[specifier.exported.name] = {
        module: normalize(ui + decl.source.value),
        typeOnly: decl.exportKind === "type" || specifier.exportKind === "type",
      };
    }
  }
  return exports;
}
