import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";

const fixture = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { actionAttributes, themeVariables } from "art-ui";
      import { createAgent } from "art-ui/behaviors";
      import "@ui-sdk/web/button";
      import "@ui-sdk/web/input";
      import "@ui-sdk/web/segmented-control";
      window.agent = createAgent();
      document.body.innerHTML = '<main data-art-ui="light">' +
        '<ui-segmented-control aria-label="Reservations" default-value="arrivals">' +
        '<ui-segmented-control-item value="arrivals">Arrivals</ui-segmented-control-item>' +
        '<ui-segmented-control-item value="departures">Departures</ui-segmented-control-item>' +
        '</ui-segmented-control>' +
        '<ui-input><input aria-label="Guest"></ui-input>' +
        '<ui-button><button>Check in</button></ui-button></main>' +
        '<section data-art-ui="dark"><div data-art-depth="3">Room</div></section>' +
        '<button id="outside">Outside</button>';
      const button = document.querySelector("button");
      for (const [key, value] of Object.entries(actionAttributes("rowDecision"))) {
        button.setAttribute(key, value);
      }
      window.count = 0;
      document.querySelector("ui-button").addEventListener("action", event => {
        window.count++;
        if (window.count > 1) event.detail.waitUntil(new Promise(resolve => window.finish = resolve));
      });
      window.themeVariables = themeVariables;
    `,
  },
  bundle: true,
  write: false,
});

test("a browser consumer supports agent, keyboard, pointer and touch input", async t => {
  const browser = await chromium.launch({ channel: process.env.ART_UI_BROWSER || "chrome" });
  t.after(() => browser.close());
  const errors = [];
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      hasTouch: touch,
      viewport: { width: touch ? 390 : 1120, height: 700 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5000);
    page.on("pageerror", err => errors.push(err.message));
    await page.addStyleTag({ path: "dist/styles.css" });
    await page.addScriptTag({ content: fixture.outputFiles[0].text });
    const button = page.getByRole("button", { name: "Check in" });
    const field = page.getByRole("textbox", { name: "Guest" });
    const arrivals = page.getByRole("radio", { name: "Arrivals" });
    const departures = page.getByRole("radio", { name: "Departures" });
    assert.equal(await button.evaluate(el => el.offsetHeight), touch ? 36 : 32);
    assert.equal(await field.evaluate(el => getComputedStyle(el).borderRadius), touch ? "8px" : "9999px");
    assert.equal(await button.evaluate(el => getComputedStyle(el).transitionDuration), "0s");
    assert.equal(await page.locator("main").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(245, 245, 245)");
    assert.equal(await page.locator("section").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(14, 14, 14)");
    assert.notEqual(await page.locator("[data-art-depth]").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(14, 14, 14)");
    assert.equal(await page.locator("#outside").evaluate(el => getComputedStyle(el).getPropertyValue("--art-primary")), "");
    if (touch) {
      await departures.tap();
      assert.equal(await departures.isChecked(), true);
      await button.tap();
      assert.equal(await page.evaluate(() => window.count), 1);
      assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true);
    } else {
      await page.keyboard.press("Tab");
      assert.equal(await arrivals.evaluate(el => el === document.activeElement), true);
      await page.keyboard.press("ArrowRight");
      assert.equal(await departures.isChecked(), true);
      await page.locator("main").evaluate(el => el.dir = "rtl");
      await page.keyboard.press("ArrowRight");
      assert.equal(await arrivals.isChecked(), true);
      const labels = await page.evaluate(() => window.agent.snapshot().map(entry => entry.label));
      assert.deepEqual(labels.sort(), ["Check in", "Guest", "Reservations"]);
      const result = await page.evaluate(() => window.agent.act({ steps: [
        { ref: "Reservations", action: "setValue", args: ["departures"] },
        { ref: "Guest", action: "setValue", args: ["Maya"] },
        { ref: "Check in", action: "press" },
      ] }));
      assert.equal(result.ok, true, result.error?.message);
      assert.equal(await field.inputValue(), "Maya");
      assert.equal(await departures.isChecked(), true);
      assert.equal(await page.evaluate(() => window.count), 1);
      await button.click();
      await button.evaluate(el => el.click());
      assert.equal(await page.evaluate(() => window.count), 2);
      assert.equal(await button.evaluate(el => el.hasAttribute("data-pending")), true);
      await page.evaluate(() => window.finish());
      await page.waitForFunction(() => !document.querySelector("button").hasAttribute("data-pending"));
      await page.locator("main").evaluate(root => {
        for (const [key, value] of Object.entries(window.themeVariables("light", { ink: "#14532d" }))) {
          root.style.setProperty(key, value);
        }
        root.style.setProperty("--art-control-radius", "10px");
      });
      assert.equal(await field.evaluate(el => getComputedStyle(el).color), "rgb(20, 83, 45)");
      assert.equal(await field.evaluate(el => getComputedStyle(el).borderRadius), "10px");
      assert.equal(await page.locator("section").evaluate(el => getComputedStyle(el).getPropertyValue("--art-control-radius").trim()), "9999px");
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
});
