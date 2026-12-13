import test from "node:test";
import assert from "node:assert/strict";
import { actionAttributes, layerDepth, palettes, themeVariables } from "art-ui";
import { action, textEntry, viewSwitch, panelTabs } from "art-ui/behaviors";
import { partAttrs } from "@ui-sdk/core/testing";

test("theme overrides are scoped and all token references resolve", () => {
  for (const theme of ["light", "dark"]) {
    const baseline = themeVariables(theme);
    const customized = themeVariables(theme, { accent: "#8b5cf6" });
    assert.equal(customized["--art-accent"], "#8b5cf6");
    assert.deepEqual(themeVariables(theme), baseline);
    assert.equal(Object.isFrozen(palettes[theme]), true);
    assert.deepEqual(Object.keys(baseline).filter(key => baseline[key] !== customized[key]), ["--art-accent"]);
    for (const value of Object.values(baseline)) {
      for (const [, name] of value.matchAll(/var\((--art-[\w-]+)\)/g)) {
        if (!name.startsWith("--art-layer-")) assert.ok(Object.hasOwn(baseline, name), name);
      }
    }
  }
  assert.throws(() => themeVariables("invalid"), RangeError);
});

test("menu depth honors explicit placement and stops at the top surface", () => {
  assert.equal(layerDepth(), 2);
  for (let parent = 0; parent <= 4; parent++) {
    assert.equal(layerDepth(parent), parent === 4 ? 4 : parent + 1);
    for (let explicit = 0; explicit <= 4; explicit++) {
      assert.equal(layerDepth(parent, explicit), explicit);
    }
  }
});

test("equal prominence in different contexts can be customized independently", () => {
  assert.equal(actionAttributes("confirm")["data-art-variant"], "primary");
  assert.equal(actionAttributes("send")["data-art-finish"], "flat");
  const overrides = { launcher: "primary" };
  assert.equal(actionAttributes("launcher", "md", overrides)["data-art-variant"], "primary");
  assert.equal(actionAttributes("cardAction", "md", overrides)["data-art-variant"], "secondary");
  assert.equal(actionAttributes("launcher")["data-art-variant"], "secondary");
});

test("the behavior entry works in server code without a DOM or a renderer", () => {
  const save = action({ id: "save", disabled: true });
  const field = textEntry({ id: "name", defaultValue: "Maya" });
  const choice = viewSwitch({ id: "arrivals", defaultValue: "arrival" });
  const tabs = panelTabs({ id: "details", defaultValue: "reservation" });
  try {
    assert.equal(partAttrs(save.part("root"))["data-slot"], "button");
    assert.equal(partAttrs(field.part("root"))["data-filled"], "");
    assert.equal(partAttrs(choice.part("root")).role, "radiogroup");
    assert.equal(partAttrs(tabs.part("list")).role, "tablist");
  } finally {
    for (const control of [save, field, choice, tabs]) control.destroy();
  }
});
