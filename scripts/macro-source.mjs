import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { build } from "esbuild";

export const revision = readFileSync("src/index.ts", "utf8").match(/macroRevision = "([a-f0-9]{40})"/)[1];
export const web = "apps/web/src/";
export const ui = web + "components/ui/";

export function readSource(repo) {
  const git = (args, input) => execFileSync("git", ["--no-replace-objects", "-C", repo, ...args], {
    input, maxBuffer: 384 * 1024 * 1024,
  });
  const listing = git(["ls-tree", "-rz", revision, "--", web, "apps/web/docs", "apps/web/AGENTS.md",
    "apps/web/tests", "packages/email-renderer", "apps/web/index.html", "apps/marketing/index.html",
    "apps/marketing/src", "apps/docs", ".agents/rules/web", "docs/agent-guide",
    "docs/architecture/frontend-features.md", "rules/ast-grep", "packages/entity-icons",
    "packages/agent-portrait", "packages/graphics", "packages/lexical-core", "packages/spreadsheet",
  ]).toString().split("\0");
  const files = [];
  for (const entry of listing) {
    if (!entry.startsWith("100")) continue;
    const [metadata, path] = entry.split("\t");
    if (!/\.(tsx?|jsx?|css|svg|mdx?|ya?ml|html)$/.test(path)) continue;
    if (/^rules\/ast-grep\/(?!tsx?-|css-)/.test(path)) continue;
    if (path.includes("/generated/") && !/\.(tsx|css)$/.test(path)) continue;
    files.push({ path, hash: metadata.split(" ")[2] });
  }
  const objects = git(["cat-file", "--batch"], files.map(file => file.hash + "\n").join(""));
  let offset = 0;
  const sources = new Map();
  for (const { path, hash } of files) {
    const headerEnd = objects.indexOf(10, offset);
    const [id, type, size] = objects.toString("ascii", offset, headerEnd).split(" ");
    const bytes = objects.subarray(headerEnd + 1, headerEnd + 1 + Number(size));
    const digest = createHash("sha1").update("blob " + size + "\0").update(bytes).digest("hex");
    if (type !== "blob" || hash !== id || digest !== hash) throw Error("Invalid blob " + path);
    sources.set(path, bytes.toString());
    offset = headerEnd + Number(size) + 2;
  }
  return { files, sources };
}

// Only the pinned theme definitions and their pure color functions run during capture.
export async function themePresets(sources) {
  const prefix = web + "features/theme/";
  const result = await build({
    stdin: {
      contents: `
        import {DEFAULT_THEMES} from './themes/index';
        import {themeCssVars} from './utils/themeCssVars';
        import {normalizeThemeColorTokens} from './utils/themeColorTokens';
        export default DEFAULT_THEMES.map(({name, mode, colorTokens}) => {
          const tokens = normalizeThemeColorTokens(colorTokens, mode);
          const css = themeCssVars({mode, colorTokens});
          return {name, mode, tokens, accentInk: css["--button-accent-ink"],
            accentStateMix: css["--button-accent-state-mix"]};
        });
      `,
      resolveDir: process.cwd(),
    },
    format: "esm", bundle: true, write: false, platform: "node",
    plugins: [{
      name: "pinned-theme",
      setup(builder) {
        builder.onResolve({ filter: /^\./ }, args => {
          if (args.namespace === "file") return;
          const path = posix.join(posix.dirname(args.importer), args.path) + ".ts";
          if (!/^(themes|utils)\/[\w-]+\.ts$/.test(path)) throw Error("Invalid theme import " + path);
          return { path, namespace: "macro" };
        });
        builder.onLoad({ filter: /.*/, namespace: "macro" }, args => ({
          contents: sources.get(prefix + args.path), loader: "ts", resolveDir: process.cwd(),
        }));
      },
    }],
  });
  const code = Buffer.from(result.outputFiles[0].contents).toString("base64");
  return (await import("data:text/javascript;base64," + code)).default;
}
