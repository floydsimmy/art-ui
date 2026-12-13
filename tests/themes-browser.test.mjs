import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { build } from "esbuild";
import { themePresets, presetVariables } from "art-ui/themes";
import { systemIcons } from "art-ui/icons";

test("all preset colors resolve and real SDK controls reflect selection and focus", async t => {
  const browser = await chromium.launch({ channel: process.env.ART_UI_BROWSER || "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const fixture = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      import "@ui-sdk/web/checkbox";
      import "@ui-sdk/web/switch";
      import "@ui-sdk/web/radio";
    ` },
    bundle: true, write: false,
  });
  await page.setContent(`<main data-art-ui="light">
    <ui-checkbox aria-label="Email"><ui-checkbox-indicator>${systemIcons["regular/check"]}</ui-checkbox-indicator></ui-checkbox>
    <ui-switch data-art-size="md" aria-label="Quiet"><ui-switch-thumb></ui-switch-thumb></ui-switch>
    <ui-radio-group default-value="day" aria-label="View">
      <ui-radio value="day" aria-label="Day"><ui-radio-indicator></ui-radio-indicator></ui-radio>
      <ui-radio value="week" aria-label="Week"><ui-radio-indicator></ui-radio-indicator></ui-radio>
    </ui-radio-group>
  </main>`);
  await page.addStyleTag({ path: "dist/styles.css" });
  await page.addScriptTag({ content: fixture.outputFiles[0].text });
  const checkbox = page.getByRole("checkbox");
  await checkbox.press("Space");
  assert.ok(await checkbox.isChecked());
  assert.equal(await checkbox.evaluate(el => el.offsetWidth), 16);
  assert.equal(await checkbox.evaluate(el => getComputedStyle(el).outlineWidth), "2px");
  const toggle = page.getByRole("switch");
  await toggle.click();
  assert.ok(await toggle.isChecked());
  assert.deepEqual(await toggle.evaluate(el => [el.offsetWidth, el.offsetHeight]), [40, 20]);
  const thumb = page.locator("ui-switch-thumb");
  assert.equal(await thumb.evaluate(el => getComputedStyle(el).translate), "22px");
  await page.getByRole("radio", { name: "Day" }).press("ArrowRight");
  assert.ok(await page.getByRole("radio", { name: "Week" }).isChecked());
  for (const { name, mode } of themePresets) {
    const result = await page.locator("main").evaluate((root, { mode, name, vars }) => {
      root.dataset.artUi = mode;
      root.dataset.artPreset = name;
      const css = getComputedStyle(root);
      const unresolved = Object.keys(vars).filter(key =>
        !css.getPropertyValue(key).trim() ||
        (key !== "--art-control-shadow" && !CSS.supports("color", css.getPropertyValue(key))));
      const check = getComputedStyle(root.querySelector("ui-checkbox"));
      return { unresolved, accent: css.getPropertyValue("--art-accent").trim(),
        stroke: getComputedStyle(root.querySelector("svg")).strokeWidth,
        checked: check.backgroundColor, color: check.color };
    }, { name, mode, vars: presetVariables(name) });
    assert.deepEqual(result.unresolved, [], name);
    assert.equal(result.accent, presetVariables(name)["--art-accent"], name);
    assert.equal(result.stroke, mode === "light" ? "1.7px" : "2px", name);
    assert.notEqual(result.checked, "rgba(0, 0, 0, 0)", name);
    assert.notEqual(result.color, result.checked, name);
  }
  assert.deepEqual(errors, []);
});
