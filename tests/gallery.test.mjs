import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { gallery, pages } from "../scripts/gallery.mjs";
import { once } from "node:events";

test("gallery renders each documented component and supports keyboard and touch", async (t) => {
  const server = await gallery();
  server.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const browser = await chromium.launch({ channel: process.env.ART_UI_BROWSER || "chrome" });
  t.after(() => browser.close());
  const errors = [];
  const page = await browser.newPage({ reducedMotion: "reduce", hasTouch: true });
  page.setDefaultTimeout(3500);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const url = "http://127.0.0.1:" + server.address().port;
  await page.goto(url);
  const preview = page.locator(".preview");
  const visit = async (name) => {
    await page.goto(url + "#" + name);
    await page.locator('[data-example="' + name + '"]').waitFor();
  };
  for (const name of Object.keys(pages)) {
    try {
      await visit(name);
      assert.deepEqual(errors, [], name + " " + errors.join("\n"));
    } catch (e) {
      throw new Error(name + " " + errors.join("\n"), { cause: e });
    }
  }
  await visit("Button");
  await preview.getByText("Save").tap();
  await preview.getByText("Saved").waitFor();
  await page.getByText("Dark mode").tap();
  assert.equal(await page.locator("[data-art-react]").getAttribute("data-art-react"), "dark");
  await visit("Dialog");
  await preview.getByRole("button").press("Enter");
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.locator(".preview button:focus").waitFor();
  await page.setViewportSize({ width: 390, height: 720 });
  await visit("Questionnaire");
  await preview.getByText("PDF").tap();
  await preview.getByText("Submit").tap();
  assert.equal(await preview.locator("output").innerText(), "PDF");
  await visit("Trace");
  await preview.getByText("Approve").tap();
  await preview.getByText("running").waitFor();
  assert.deepEqual(errors, []);
});

test("individual component imports match the React entry", async () => {
  const all = await import("art-ui/react");
  assert.equal(Object.keys(pages).length, 77);
  for (const name of Object.keys(pages)) {
    const path = name.replace(/[a-z][A-Z]/g, (m) => m[0] + "-" + m[1]).toLowerCase();
    const entry = await import("art-ui/react/" + path);
    assert.ok(entry[name], name);
    assert.equal(entry[name], all[name]);
  }
});
