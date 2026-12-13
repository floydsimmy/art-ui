import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

test("a collection fills its pane and record visibility follows the pane width", async t => {
  const browser = await chromium.launch({ channel: process.env.ART_UI_BROWSER || "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.setContent(`<div data-art-ui="light">
    <section style="width: 1000px" data-art-workspace aria-label="Dispatch">
      <div data-art-panes>
        <section data-art-collection aria-label="Assignments">
          <header data-art-bar="collection">
            <div data-art-bar-group>Dispatch</div><div data-art-bar-group>Today</div>
          </header>
          <label>Search <input value="Depot A"></label>
          <button>Assignment A1</button>
        </section>
        <aside data-art-record aria-label="Assignment A1">
          <h2 tabindex="-1">Assignment A1</h2>
          <label>Handover <textarea></textarea></label>
          <button>Back to dispatch</button>
        </aside>
      </div>
    </section>
  </div>
  <section data-art-workspace><aside data-art-record>Other workspace</aside></section>
  <script>
    const panes = document.querySelector("[data-art-panes]");
    const opener = panes.querySelector("button");
    opener.onclick = () => {
      panes.setAttribute("data-art-record-open", "");
      panes.querySelector("h2").focus();
    };
    panes.querySelector("aside button").onclick = () => {
      panes.removeAttribute("data-art-record-open");
      opener.focus();
    };
  </script>`);
  for (const entry of ["art-ui/styles.css", "art-ui/workspace.css"]) {
    await page.addStyleTag({ path: fileURLToPath(import.meta.resolve(entry)) });
  }
  const collection = page.getByRole("region", { name: "Assignments", includeHidden: true });
  const detail = page.locator("[data-art-ui] [data-art-record]");
  const opener = page.getByRole("button", { name: "Assignment A1" });
  assert.equal(await detail.isVisible(), false);
  assert.equal((await collection.boundingBox()).width, 1000);
  await opener.press("Enter");
  assert.equal(await detail.isVisible(), true);
  assert.equal((await detail.boundingBox()).width, 420);
  assert.equal((await collection.boundingBox()).width, 580);
  await page.getByLabel("Handover").fill("Call on arrival");

  const workspace = page.getByRole("region", { name: "Dispatch", exact: true });
  await workspace.evaluate(el => { el.style.width = "721px"; });
  assert.equal((await collection.boundingBox()).width, 320);
  await workspace.evaluate(el => { el.style.width = "720px"; });
  assert.equal(await collection.isVisible(), false);
  assert.equal((await detail.boundingBox()).width, 720);
  assert.equal(await page.getByLabel("Handover").inputValue(), "Call on arrival");
  await page.getByRole("button", { name: "Back to dispatch" }).click();
  assert.equal(await detail.isVisible(), false);
  assert.equal(await page.getByLabel("Search").inputValue(), "Depot A");
  assert.equal(await opener.evaluate(el => el === document.activeElement), true);
  assert.equal(await page.getByText("Other workspace").isVisible(), true);
});
