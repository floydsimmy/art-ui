import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { validateFingerprint, visualFingerprint, visuallySimilar } from "../skills/art-ui/scripts/visual.mjs";

const styles = `
  * { box-sizing: border-box }
  body { margin: 0; font: 16px system-ui; color: var(--ink); background: var(--paper) }
  header, section { display:flex; justify-content: space-between; align-items:center; gap:12px }
  header { height: 76px; border-bottom: 1px solid; padding: 0 4vw }
  h1 { font-size: 23px; font-weight:500 }
  button { color:var(--paper); background:var(--accent); border:0; border-radius:8px; padding:10px }
  main { padding: 16px 4vw }
  section { height: 68px; border-bottom: 1px solid var(--line) }
  section span { background: var(--line); padding: 4px; border-radius:8px }
  article { display:grid; align-items:end; grid-template-columns:repeat(6,1fr); gap:3vw; height:80vh; padding:6vw }
  article div { background:var(--accent); border-radius:8px }
`;
const light = "--paper:white; --ink:#171717; --accent:#262626; --line:#dedede";
const dark = "--paper:#171717; --ink:white; --accent:#fafafa; --line:#404040";
const color = "--paper:#fbf3e2; --ink:#14213d; --accent:#174912; --line:#ddc783";

test("real desktop and mobile captures compare structure across appearance and copy changes", async (t) => {
  const browser = await chromium.launch({ channel: process.env.ART_UI_BROWSER || "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const fingerprints = [];
  for (const [viewport, width, height] of [
    ["desktop", 1440, 900],
    ["mobile", 390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const capture = async (body, theme = light) => {
      await page.setContent(`<!doctype html><style>${styles}</style><body style="${theme}">${body}</body>`);
      return page.screenshot();
    };
    const list = (title, action, detail, status) => `
      <header><h1>${title}</h1><button>${action}</button></header>
      <main>${Array.from({ length: 10 }, (_, i) => `<section>${detail} ${i + 1}<span>${status}</span></section>`).join("")}</main>`;
    const original = list("Client files", "New file", "Report", "Complete");
    const png = await capture(original);
    const first = visualFingerprint(png, viewport);
    fingerprints.push(first);
    validateFingerprint(first, viewport);
    assert.equal(Buffer.byteLength(first), viewport === "desktop" ? 595 : 530);
    assert.doesNotMatch(first, /Report|Client files|Complete/);
    assert.equal(first, visualFingerprint(PNG.sync.write(PNG.sync.read(png)), viewport));
    assert.equal(visuallySimilar(first, first), true);
    for (const [change, body, theme] of [
      ["dark", original, dark],
      ["recolored", original, color],
      ["shifted", original, light + "; transform: translate(4px, 3px)"],
      ["renamed", list("Arrival manifest", "Add package", "Delivery number", "In transit"), dark],
    ]) {
      const next = visualFingerprint(await capture(body, theme), viewport);
      assert.notEqual(JSON.parse(first).sha256, JSON.parse(next).sha256);
      assert.equal(visuallySimilar(first, next), true, viewport + " " + change);
    }
    const chart =
      original.split("<main>")[0] +
      "<article>" +
      [40, 80, 25, 100, 55, 20].map((h) => `<div style="height:${h}%"></div>`).join("") +
      "</article>";
    const bars = visualFingerprint(await capture(chart), viewport);
    assert.equal(visuallySimilar(first, bars), false);
    assert.equal(visuallySimilar(bars, first), false);
    const heading = `<style>
      body {padding:30px; margin:8px}
      h2 {font-size:24px; font-weight:500}
      ul {padding:0}
      li {display:flex; justify-content:space-between; border-bottom:1px solid #eee; padding:12px}
      button {padding:2px 6px}
    </style><h2>Items</h2>`;
    const rows = (label, count) =>
      heading +
      "<ul>" +
      Array.from({ length: count }, (_, i) => `<li>${label} ${i + 1}<button>View</button></li>`).join("") +
      "</ul>";
    const brief = visualFingerprint(await capture(rows("Bar", 6)), viewport);
    const extended = visualFingerprint(await capture(rows("Shipment order", 18)), viewport);
    assert.equal(visuallySimilar(brief, extended), true, viewport + " longer collection");
    assert.equal(visuallySimilar(extended, brief), true, viewport + " shorter collection");
    const sameHeading = visualFingerprint(
      await capture(heading + chart.slice(chart.indexOf("<article>"))),
      viewport,
    );
    assert.equal(visuallySimilar(brief, sameHeading), false, viewport + " shared title only");
    for (const empty of ["", "<small>Loading</small>"]) {
      const blank = await capture(empty);
      assert.throws(() => visualFingerprint(blank, viewport), /blank|sparse/);
    }
    const other = viewport === "desktop" ? "mobile" : "desktop";
    assert.throws(() => visualFingerprint(png, other), /Expected/);
    const badCrc = Buffer.from(png);
    badCrc[29] ^= 1;
    assert.throws(() => visualFingerprint(badCrc, viewport));
    assert.throws(() => visualFingerprint(png.subarray(0, -12), viewport));
    assert.throws(() => validateFingerprint(first, other));
    const data = JSON.parse(first);
    for (const bad of [
      "",
      first + " ",
      JSON.stringify({ ...data, extra: "text" }),
      JSON.stringify({ ...data, edges: "!" }),
      JSON.stringify({
        ...data,
        edges: Buffer.alloc(Buffer.from(data.edges, "base64").length).toString("base64"),
      }),
      JSON.stringify({ ...data, sha256: "wrong" }),
      JSON.stringify({ ...data, v: 2 }),
    ]) {
      assert.throws(() => validateFingerprint(bad, viewport));
      assert.throws(() => visuallySimilar(first, bad));
    }
  }
  assert.throws(() => visuallySimilar(...fingerprints), /viewport/);
});

test("invalid inputs fail closed", () => {
  for (const invalid of [null, undefined, "", Buffer.alloc(0), Buffer.alloc(200)]) {
    assert.throws(() => visualFingerprint(invalid, "desktop"));
    assert.throws(() => validateFingerprint(invalid, "desktop"));
  }
  assert.throws(() => visualFingerprint(Buffer.alloc(0), "tablet"), /viewport/);
});
