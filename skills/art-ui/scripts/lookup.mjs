import { closeSync, openSync, readFileSync, readSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const [command = "summary", term = "", filter = "", end = ""] = process.argv.slice(2);
const read = file => readFileSync(new URL("../data/" + file, import.meta.url), "utf8");
const rows = name => read(name + ".jsonl").trimEnd().split("\n").map(line => JSON.parse(line));
const { revision, counts, modules, gallery, features, publicApi } = JSON.parse(read("catalog.json"));
const normalize = s => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const same = s => normalize(s) === normalize(term);
const contains = (s, query = term) => s.toLowerCase().includes(query.toLowerCase());
const pathMatches = item => contains(item.path, filter);
const limit = Number(process.env.ART_UI_LIMIT ?? 12);
const offset = Number(process.env.ART_UI_OFFSET ?? 0);
const sourceUrl = "https://raw.githubusercontent.com/macro-inc/macro/" + revision + "/";

async function lookup() {
  if (!Number.isInteger(limit) || limit < 1 || !Number.isInteger(offset) || offset < 0) {
    throw Error("Use a positive ART_UI_LIMIT and a nonnegative ART_UI_OFFSET");
  }
  const page = matches => ({
    total: matches.length, offset, results: matches.slice(offset, offset + limit),
  });
  if (command === "summary") {
    return { counts, gallery: gallery.map(g => g.name), shared: modules.map(m => m.name),
      features: features.map(f => f.name), presets: JSON.parse(read("presets.json")).map(p => p.name) };
  }
  if (!term) throw Error("Supply a term. See references/lookup.md for commands.");
  switch (command) {
    case "component": {
      const implementations = modules.filter(m => same(m.name) || m.exports.some(same));
      const pages = gallery.filter(g => same(g.name) || g.exports?.some(same) ||
        implementations.some(m => m.pages.includes(g.name)));
      const api = Object.entries(publicApi).filter(([name]) => same(name));
      if (!implementations.length && !pages.length && !api.length) {
        throw Error("No matching name. Check summary or try paths.");
      }
      return { pages, implementations, exports: Object.fromEntries(api) };
    }
    case "demo": {
      const demo = rows("demos").find(d => same(d.page) && d.id === filter);
      if (!demo) throw Error("Use the exact demo id from component");
      const doc = gallery.find(g => g.name === demo.page);
      return { ...demo, path: doc.path, line: doc.demos.find(d => d.id === filter).line, imports: doc.imports };
    }
    case "uses": {
      const matches = [];
      for (const v of rows("views").filter(pathMatches)) {
        if (!v.path.startsWith("apps/web/src/") || v.path.includes("/ui-gallery/") ||
            v.path.startsWith("apps/web/src/components/ui/")) continue;
        for (const [ref, line] of Object.entries(v.uses)) {
          if (same(ref) || same(ref.split(".")[0])) matches.push({ path: v.path, line, ref });
        }
      }
      return page(matches);
    }
    case "feature": {
      const feature = features.find(f => same(f.name));
      if (!feature) throw Error("Unknown feature. Check summary for exact names.");
      const paths = rows("views").filter(v => v.path.startsWith(feature.path) && pathMatches(v))
        .map(v => v.path);
      const tests = rows("files").filter(f => f.path.startsWith(feature.path) &&
        /\.(spec|test|e2e)\.tsx?$/.test(f.path) && pathMatches(f)).map(f => f.path);
      return { ...feature, ...page(paths), tests: page(tests) };
    }
    case "view": {
      const matches = rows("views").filter(v => contains(v.path) && pathMatches(v));
      const exact = matches.find(v => v.path === term);
      if (exact) return exact;
      return matches.length === 1 ? matches[0] : page(matches.map(v => v.path));
    }
    case "guides":
      return page(rows("guides").filter(pathMatches).flatMap(g => g.headings
        .filter(h => contains(h.title) || contains(g.path)).map(h => ({ path: g.path, ...h }))));
    case "paths":
      return page(rows("files").filter(f => contains(f.path) && pathMatches(f)).map(f => f.path));
    case "rules":
      return page(rows("rules").filter(r => pathMatches(r) && contains(JSON.stringify(r))));
    case "styles": {
      const matched = rows("styles").filter(r => pathMatches(r) && contains(r.name));
      return page(matched.sort((a, b) => Number(b.name === term) - Number(a.name === term)));
    }
    case "icons":
      return page(Object.keys(JSON.parse(read("icons.json"))).filter(s => contains(s) && contains(s, filter)));
    case "preset": {
      const preset = JSON.parse(read("presets.json")).find(p => same(p.name));
      if (!preset) throw Error("Unknown preset. Check summary for names.");
      return preset;
    }
    case "source": {
      const file = rows("files").find(f => f.path === term);
      if (!file) throw Error("Use an exact indexed path from paths.");
      const start = Number(filter || 1);
      const stop = Number(end || start + 79);
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(stop) || start < 1 || stop < start) {
        throw Error("Use a one-based inclusive line range");
      }
      let bytes;
      if (file.bytes) {
        const fd = openSync(new URL("../data/offline.jsonl", import.meta.url), "r");
        try {
          const record = Buffer.alloc(file.bytes);
          let count = 0;
          while (count < file.bytes) {
            const size = readSync(fd, record, count, file.bytes - count, file.offset + count);
            if (!size) throw Error("Incomplete offline capture");
            count += size;
          }
          bytes = Buffer.from(JSON.parse(record.toString()).text);
        } finally {
          closeSync(fd);
        }
      } else if (process.env.ART_UI_MACRO) {
        bytes = execFileSync("git", ["--no-replace-objects", "-C", process.env.ART_UI_MACRO,
          "show", revision + ":" + term], { maxBuffer: 32 * 1024 * 1024 });
      } else {
        const url = sourceUrl + term.split("/").map(encodeURIComponent).join("/");
        if (process.env.ART_UI_FETCH !== "1") throw Error("Set ART_UI_MACRO to a checkout or ART_UI_FETCH=1 for " + url);
        const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
        if (!response.ok) throw Error("Upstream HTTP " + response.status);
        bytes = Buffer.from(await response.arrayBuffer());
      }
      const hash = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
      if (hash !== file.hash) throw Error("Source hash mismatch for " + term);
      const lines = bytes.toString().split("\n");
      if (start > lines.length) throw Error("Range exceeds " + lines.length + " lines");
      return { path: term, hash, totalLines: lines.length, start, lines: lines.slice(start - 1, stop) };
    }
    default: throw Error("Unknown command. See references/lookup.md.");
  }
}

try {
  console.log(JSON.stringify({ revision, ...await lookup() }, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
