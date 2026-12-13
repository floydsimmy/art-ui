import { build } from "esbuild";
import { parse } from "@babel/parser";
import { readFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

const source = readFileSync("gallery/examples.tsx", "utf8");
const program = parse(source, { sourceType: "module", plugins: ["typescript", "jsx"] }).program;
const examples = program.body.find((n) => n.type === "ExportNamedDeclaration").declaration.declarations[0]
  .init.properties;
const aliases = {
  Sheet: "drawer",
  DropdownMenu: "menu",
  ContextMenu: "menu",
  InputOTP: "otp-input",
  RadioGroup: "radio",
  ToggleGroup: "toggle",
  Sonner: "toast",
  InputGroup: "input",
  MessageScroller: "scroll-area",
};
const notes = {
  Button: "variant? primary | secondary | ghost | danger. size? xs | sm | md | lg | xl.",
  Field: "label? ReactNode renders FieldLabel before the control.",
  Sheet: 'Drawer with side="right" by default.',
  Sonner: "Alias for ToastRegion. Mount once and call toast(message).",
  Chart:
    "label: string. data: array of unique labels and finite nonnegative values. Values are printed alongside bars.",
  Message: "author: string. streaming? boolean sets aria-busy. Supply updated text as children.",
  Trace:
    "title: ReactNode. status: queued | running | awaiting approval | completed | failed | cancelled. onDecision(approved) and onRetry() may return promises. Host owns status. Press Enter on the summary to expand.",
  Questionnaire:
    "question: string. options: unique strings. onAnswer(value) may return a promise. value or defaultValue and onValueChange control selection. Use arrows to choose and Enter to submit.",
  Attachment: "name and href are required. Supply a trusted download URL. Enter follows the link.",
  CodeBlock: "children: string. language? string. Text is rendered literally.",
  AspectRatio: "ratio? number. Defaults to 1. Give media alternative text.",
  Direction: "dir: rtl | ltr | auto. Inherited by descendants.",
  MessageScroller: "Wrap messages in this log. Scroll up to pause automatic following.",
  Form: "Native form. Use onSubmit and name each field. Enter submits a valid form.",
  NativeSelect: "Native select. Use onChange, option children and an accessible label. Use arrows to select.",
  ButtonGroup: "Name the group with aria-label. Tab between its buttons.",
};
export const pages = Object.fromEntries(
  examples.map(({ key, value }) => {
    const name = key.name;
    const slug = aliases[name] ?? name.replace(/[a-z][A-Z]/g, (m) => m[0] + "-" + m[1]).toLowerCase();
    const path = "node_modules/@ui-sdk/react/docs/components/" + slug + ".md";
    const doc = existsSync(path) ? readFileSync(path, "utf8") : "";
    const code = source.slice(value.start, value.end);
    const snippet =
      '"use client";\nimport * as A from "art-ui/react";\n' +
      (code.includes("useState") ? 'import { useState } from "react";\n' : "") +
      "\nconst Example = " +
      code +
      ";\nexport default Example;";
    const api = doc.split("## API Reference\n")[1]?.split("\n## ")[0] ?? "";
    const keys = doc.split("## Accessibility\n")[1]?.split(/\n## |### Tested Behavior/)[0] ?? "";
    const native = {
      Sidebar: "aside",
      Breadcrumb: "nav",
      Card: "section",
      Kbd: "kbd",
      Table: "table",
      Badge: "span",
      Marker: "mark",
      Spinner: "span",
      Alert: "div role=alert",
      Empty: "div role=status",
      Skeleton: "div aria-hidden",
    };
    const summary =
      notes[name] ??
      doc.split("\n")[2] ??
      "Native " +
        (native[name] ?? "div") +
        " props and ref. Supply descriptive children. Static content has no keyboard actions.";
    return [
      name,
      {
        snippet,
        summary,
        api: [api, keys].filter(Boolean).join("\n").replaceAll("@ui-sdk/react/", "art-ui/react/"),
      },
    ];
  }),
);
export async function gallery() {
  const { outputFiles } = await build({
    entryPoints: ["gallery/main.tsx"],
    bundle: true,
    write: false,
    define: { __PAGES__: JSON.stringify(pages) },
    jsx: "automatic",
  });
  const files = {
    "/": [
      "text/html",
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Art UI SDK</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/react.css"><link rel="stylesheet" href="/gallery.css"><div id="root"></div><script src="/app.js"></script></html>',
    ],
    "/app.js": ["text/javascript", outputFiles[0].contents],
    "/react.css": ["text/css", readFileSync("dist/react.css")],
    "/gallery.css": ["text/css", readFileSync("gallery/styles.css")],
  };
  return createServer((req, res) => {
    if (!Object.hasOwn(files, req.url)) return res.writeHead(404).end();
    const [mime, body] = files[req.url];
    res.writeHead(200, { "Content-Type": mime + "; charset=utf-8" }).end(body);
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await gallery();
  server.listen(Number(process.env.PORT ?? 4173), "127.0.0.1", () =>
    console.log("http://127.0.0.1:" + server.address().port),
  );
}
