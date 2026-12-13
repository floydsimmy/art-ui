import { strict as assert } from "node:assert";
import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { chromium } from "playwright";
import { captureDesign, createDesignStudio, designAgents } from "art-ui/design";
import { createRegistry, initializeRegistry } from "../skills/art-ui/scripts/registry.mjs";

const cli = resolve("skills/art-ui/scripts/design.mjs");
const ux = { decision: "Correct a transcript", evidence: "Overlapping cues", constraints: "Keep the reply" };
const content = {
  material: "Cue file",
  copy: "A private line of dialogue",
  exception: "Restore the original",
};
const review = {
  choice: 0,
  reason: "Show how much the ranges overlap",
  risk: "Times can collide on phones",
  lesson: "Keep the times outside scaled marks",
  motif: { mark: "bar", encoding: "length", relation: "overlap", arrangement: "opposed" },
};
const concepts = [
  {
    composition: "Opposed blocks",
    focus: "Striped intersection",
    interaction: "Trim edge",
    sequence: "Collapse gap",
  },
  {
    composition: "Continuous column",
    focus: "Inline annotation",
    interaction: "Choose replacement",
    sequence: "Proof and accept",
  },
  { composition: "Stage", focus: "Changing text", interaction: "Replay", sequence: "Watch and commit" },
].map((shape) => ({
  shape,
  idea: shape.focus,
  opening: shape.composition,
  action: shape.interaction,
  narrow: "Reflow labels",
  recovery: "Undo",
}));
const record = { ux, content, concepts, review };

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "art-ui-design-"));
  const other = join(root, "other");
  mkdirSync(other);
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return {
    root,
    other,
    options: { stateDir: join(root, "state"), projectRoot: root, registryUrl: "", token: "" },
  };
}

test("CLI and host share project decisions across restarts without storing drafts or leaking a second project's feedback", (t) => {
  const { root, other, options } = fixture(t);
  const env = { ART_UI_STATE_DIR: options.stateDir };
  const run = (args, input, cwd = root) =>
    JSON.parse(execFileSync(process.execPath, [cli, ...args], { env, cwd, input }));
  const brief = run(["brief"]);
  assert.deepEqual(brief.agents, designAgents);
  assert.equal(Object.keys(brief.agents).length, 4);
  assert.ok(brief.exploration);
  for (const role of Object.keys(designAgents)) {
    assert.deepEqual(
      readFileSync(".codex/agents/" + role + ".toml"),
      readFileSync("skills/art-ui/agents/" + role + ".toml"),
    );
  }
  const draft = run(["record"], JSON.stringify(record));
  assert.equal(draft.status, "draft");
  run(["feedback", draft.id], "Rejected. Avoid long range labels");
  assert.deepEqual(run(["history"], undefined, other), []);
  const studio = createDesignStudio(options);
  t.after(() => studio.close());
  assert.equal(studio.history()[0].feedback, "Rejected. Avoid long range labels");
  assert.equal(studio.check(concepts).length, 3);
  const next = run(["brief"]);
  assert.deepEqual(next.history, studio.history());
  assert.equal(readFileSync(join(options.stateDir, "designs.sqlite")).includes(content.copy), false);
  const repeated = spawnSync(process.execPath, [cli, "check"], {
    env,
    cwd: root,
    input: JSON.stringify(record),
  });
  assert.equal(repeated.status, 1);
  assert.equal(JSON.parse(repeated.stdout).conflicts[0].prior, draft.id);
  const noService = spawnSync(process.execPath, [cli, "claim", draft.id, cli, cli], { env, cwd: root });
  assert.equal(noService.status, 1);
  assert.match(String(noService.stderr), /unverified/);
});

test("superficial changes and declined reviews force a new direction before selection", async (t) => {
  const { options } = fixture(t);
  const studio = createDesignStudio(options);
  t.after(() => studio.close());
  const cosmetic = structuredClone(concepts);
  cosmetic[1].shape = { ...concepts[0].shape, composition: "OPPOSED---BLOCKS", focus: "Something blue" };
  assert.equal(studio.check(cosmetic)[0].matches.length, 3);
  assert.throws(() => studio.record({ ...record, concepts: cosmetic }), /Repeated/);
  assert.throws(() => studio.record({ ...record, review: { ...review, choice: null } }), /rework/);
  assert.throws(() => studio.record({ ...record, review: { ...review, motif: {} } }), /motif/);
  assert.throws(() => studio.record({ ...record, review: { ...review, choice: 3 } }), /choice/);
  assert.throws(() => studio.record({ ...record, content: {} }), /content/);
  assert.deepEqual(studio.history(), []);
  const calls = [];
  const draft = await studio.generate("Fix overlapping cues", async ({ role, input, instructions }) => {
    calls.push(role);
    assert.equal(instructions, designAgents[role]);
    assert.equal(input.brief, "Fix overlapping cues");
    if (role === "art_ux") return ux;
    if (role === "art_content") return content;
    assert.deepEqual(input.ux, ux);
    assert.deepEqual(input.content, content);
    if (role === "art_direction") {
      if (!input.revision) return { concepts: cosmetic };
      if (input.revision.review) assert.equal(input.revision.review.choice, null);
      else assert.ok(input.revision.conflicts.length);
      return { concepts };
    }
    assert.ok(input.grammar.mark.includes("bar"));
    return calls.length === 5 ? { ...review, choice: null } : review;
  });
  assert.deepEqual(calls, [
    "art_ux",
    "art_content",
    "art_direction",
    "art_direction",
    "art_critique",
    "art_direction",
    "art_critique",
  ]);
  assert.equal(draft.status, "draft");
  assert.deepEqual(draft.concept, concepts[0]);
  await assert.rejects(
    studio.generate("Try again", async ({ role, input }) => {
      assert.equal(input.history[0].id, draft.id);
      return role === "art_ux" ? ux : role === "art_content" ? content : { concepts };
    }),
    /three rounds/,
  );
  assert.equal(studio.history().length, 1);
});

test("trusted build releases once across independent clients, even with changed labels, and blocks an offline registry", async (t) => {
  const { root, other, options } = fixture(t);
  const database = join(root, "registry.sqlite");
  const tokens = [randomUUID(), randomUUID()];
  initializeRegistry(database);
  const server = createRegistry({ database, tokens });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    if (server.listening) server.close();
  });
  const registryUrl = "http://127.0.0.1:" + server.address().port;
  const first = createDesignStudio({ ...options, registryUrl, token: tokens[0] });
  const second = createDesignStudio({
    stateDir: join(other, "user"),
    projectRoot: other,
    registryUrl,
    token: tokens[1],
  });
  const offline = createDesignStudio({
    stateDir: join(other, "offline"),
    projectRoot: other,
    registryUrl,
    token: tokens[1],
  });
  t.after(() => {
    first.close();
    second.close();
    offline.close();
  });
  const browser = await chromium.launch({ channel: process.env.ART_UI_BROWSER || "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const run = async ({ role }) =>
    ({ art_ux: ux, art_content: content, art_direction: { concepts }, art_critique: review })[role];
  const render = async (draft) => {
    assert.equal(draft.status, "draft");
    const initial = page.viewportSize();
    const captures = await captureDesign(page, async () => {
      await page.setContent(
        "<style>body{font:20px system-ui}p{margin:24px 0;padding:12px;background:#eee}</style><h1>Caption review</h1>" +
          Array.from({ length: 10 }, (_, i) => "<p>00:0" + i + ".120 • Cue " + i + "</p>").join(""),
      );
    });
    assert.deepEqual(page.viewportSize(), initial);
    captures.desktop = new Uint8Array(captures.desktop);
    return captures;
  };
  const result = await first.build("Caption timing", run, render);
  assert.equal(result.status, "registered");
  assert.equal(first.history()[0].receipt, result.receipt);
  await assert.rejects(first.claim(result.id, {}), /pending draft/);
  const another = createDesignStudio({
    stateDir: join(other, "preflight"),
    projectRoot: other,
    registryUrl,
    token: tokens[1],
  });
  t.after(() => another.close());
  let rendered = false;
  await assert.rejects(
    another.build(
      "Same relationship, different words",
      async (req) => {
        if (req.role === "art_critique")
          return { ...review, motif: { ...review.motif, encoding: "position" } };
        if (req.role === "art_direction") return { concepts: [concepts[1], concepts[2], concepts[0]] };
        return run(req);
      },
      async (draft) => {
        rendered = true;
        return render(draft);
      },
    ),
    /Duplicate/,
  );
  assert.equal(rendered, false);
  const relabeled = async (req) => {
    if (req.role === "art_critique")
      return {
        ...review,
        motif: { mark: "text", encoding: "order", relation: "choice", arrangement: "stacked" },
      };
    if (req.role === "art_direction") return { concepts: [concepts[2], concepts[1], concepts[0]] };
    return run(req);
  };
  await assert.rejects(second.build("New labels", relabeled, render), /Duplicate/);
  assert.equal(second.history()[0].status, "duplicate");
  assert.equal(second.history()[0].receipt, null);
  await new Promise((resolve) => server.close(resolve));
  await assert.rejects(offline.build("Service offline", run, render), /fetch failed|Delivery blocked/);
  assert.equal(offline.history()[0].status, "draft");
});
