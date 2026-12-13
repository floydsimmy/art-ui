import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";
import { createElement as h } from "react";
import { renderToString } from "react-dom/server";
import { ArtProvider, Button, Field, Input, Chart } from "art-ui/react";
import { createAgent } from "art-ui/agent";

test("a production button bundle excludes unused controls and reference data", async () => {
  const { metafile } = await build({
    stdin: { contents: 'export {Button} from "art-ui/react"', resolveDir: process.cwd() },
    bundle: true,
    format: "esm",
    metafile: true,
    write: false,
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const inputs = Object.keys(Object.values(metafile.outputs)[0].inputs);
  assert.ok(inputs.some((p) => p.endsWith("/button.js")));
  assert.deepEqual(
    inputs.filter((p) => /skills\/|calendar|drawer|chat\.js|icons\.json/.test(p)),
    [],
  );
  assert.equal(typeof createAgent, "function");
  assert.throws(
    () => renderToString(h(Chart, { label: "Sales", data: [{ label: "Mon", value: NaN }] })),
    RangeError,
  );
});

test("server markup hydrates, actions change real state, scoped portals and retries work", async (t) => {
  const html = renderToString(
    h(ArtProvider, null, h(Field, { label: "Guest" }, h(Input)), h(Button, null, "Save")),
  );
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: "jsx",
      contents: `
    import {hydrateRoot,createRoot} from "react-dom/client";
    import {ArtProvider,ArtPortal,Button,Field,Input,Trace,Questionnaire} from "art-ui/react";
    import {createAgent} from "art-ui/agent";
    window.agent = createAgent();
    hydrateRoot(document.querySelector("main"),<ArtProvider>
      <Field label="Guest"><Input onValueChange={v=>window.guest=v}/></Field>
      <Button onClick={()=>{window.saved=window.guest}}>Save</Button>
    </ArtProvider>);
    createRoot(document.querySelector("aside")).render(<ArtProvider theme="dark" tokens={{primary:"#333333"}}>
      <ArtPortal container={document.querySelector("footer")}><Button variant="primary">Portal</Button></ArtPortal>
      <ArtProvider theme="light"><Button>Nested</Button></ArtProvider>
      <Trace title="Export" open status="failed" onRetry={async()=>{throw Error("offline")}}/>
      <Questionnaire question="Method" options={["Email","Phone"]} onAnswer={v=>{
        if (!window.attempted) {window.attempted=true; throw Error("offline")}
        window.answer=v;
      }}/>
    </ArtProvider>);
  `,
    },
    jsx: "automatic",
    bundle: true,
    write: false,
  });
  const browser = await chromium.launch({ channel: process.env.ART_UI_BROWSER || "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setContent(
    "<main>" + html + '</main><aside></aside><footer></footer><button id="outside">Outside</button>',
  );
  await page.addStyleTag({ path: "dist/react.css" });
  await page.addScriptTag({ content: outputFiles[0].text });
  await page.waitForFunction(() => window.agent.snapshot().some((e) => e.label === "Guest"));
  const result = await page.evaluate(() =>
    window.agent.act({
      steps: [
        { ref: "Guest", action: "setValue", args: ["Maya"] },
        { ref: "Save", action: "press" },
      ],
    }),
  );
  assert.equal(result.ok, true, result.error?.message);
  assert.equal(await page.evaluate(() => window.saved), "Maya");
  const color = (selector) => page.locator(selector).evaluate((e) => getComputedStyle(e).backgroundColor);
  assert.equal(await color("footer button"), "rgb(51, 51, 51)");
  assert.equal(await color("aside button[data-variant=secondary]:has-text('Nested')"), "rgb(255, 255, 255)");
  assert.equal(await page.locator("footer div").getAttribute("data-art-react"), "dark");
  assert.notEqual(await page.locator("#outside").evaluate((e) => getComputedStyle(e).borderRadius), "8px");
  await page.getByText("Retry").click();
  await page.getByText("Action failed. Try again.").waitFor();
  await page.getByText("Email").click();
  await page.getByText("Submit").click();
  await page.getByText("Could not send your answer. Try again.").waitFor();
  await page.getByText("Submit").click();
  assert.equal(await page.evaluate(() => window.answer), "Email");
  assert.deepEqual(errors, []);
});
