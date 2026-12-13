import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import { createRegistry, initializeRegistry } from "../skills/art-ui/scripts/registry.mjs";
import { visualFingerprint } from "../skills/art-ui/scripts/visual.mjs";

const tokens = [randomUUID(), randomUUID()];
const hash = (value) => createHash("sha256").update(value).digest("hex");

function capture(view, vertical, ink = 0) {
  const [width, height] = view === "desktop" ? [1440, 900] : [390, 844];
  const image = new PNG({ width, height });
  image.data.fill(255);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((vertical ? x : y) % 44 < 8) {
        const i = (y * width + x) * 4;
        image.data.fill(ink, i, i + 3);
      }
    }
  }
  return visualFingerprint(PNG.sync.write(image), view);
}

const first = {
  motif: ["bar", "length", "overlap", "opposed"].map(hash),
  shape: ["left rail", "schedule", "drag", "review"].map(hash),
  desktop: capture("desktop", false),
  mobile: capture("mobile", false),
};
const second = {
  motif: ["point", "size", "change", "parallel"].map(hash),
  shape: ["grid", "cover", "select", "inspect"].map(hash),
  desktop: capture("desktop", true),
  mobile: capture("mobile", true),
};

async function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), "art-registry-"));
  const database = join(directory, "registry.sqlite");
  initializeRegistry(database);
  const server = createRegistry({ database, tokens });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    rmSync(directory, { recursive: true, force: true });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { database, url: "http://127.0.0.1:" + server.address().port };
}

async function post(url, value, token = tokens[0]) {
  const response = await fetch(url + "/v1/claim", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(value),
  });
  return { status: response.status, body: await response.json() };
}

test("registry fails closed on invalid configuration and untrusted requests", async (t) => {
  const { url, database } = await fixture(t);
  for (const invalid of [undefined, [], [""], ["short"], [tokens[0], tokens[0]]]) {
    assert.throws(() => createRegistry({ database, tokens: invalid }), /TOKENS/);
  }
  assert.throws(() => createRegistry({ database: ":memory:", tokens }), /DB/);
  const health = await fetch(url + "/health");
  assert.equal(health.status, 200);
  assert.equal(await health.text(), "");
  assert.equal((await post(url, first, randomUUID())).status, 401);
  assert.equal((await post(url, "x".repeat(20000))).status, 413);
  for (const value of [
    null,
    { ...first, shape: first.shape.slice(1) },
    { ...first, shape: first.shape.map(() => "A".repeat(64)) },
    { ...first, desktop: first.mobile },
    { ...first, mobile: "raw" },
    { ...first, brief: "private note" },
  ]) {
    assert.equal((await post(url, value)).status, 400);
  }
  const db = new DatabaseSync(database);
  db.exec("CREATE TRIGGER deny BEFORE INSERT ON claims BEGIN SELECT RAISE(FAIL,'denied'); END");
  assert.deepEqual(await post(url, first), { status: 503, body: { error: "unavailable" } });
  db.exec("DROP TRIGGER deny");
  db.close();
  const accepted = await post(url, first);
  assert.equal(accepted.status, 201);
  assert.deepEqual(Object.keys(accepted.body), ["id"]);
  assert.match(accepted.body.id, /^[0-9a-f-]{36}$/);
  const file = readFileSync(database);
  for (const text of [...tokens, "private note", "left rail"]) assert.equal(file.includes(text), false);
});

test("same-token replay, cross-token reuse, any three axes or either visual independently conflict", async (t) => {
  const { url } = await fixture(t);
  const duplicate = { status: 409, body: { error: "duplicate" } };
  assert.equal((await post(url, first)).status, 201);
  assert.deepEqual(await post(url, first), duplicate);
  assert.deepEqual(await post(url, first, tokens[1]), duplicate);
  assert.deepEqual(await post(url, { ...second, motif: first.motif }, tokens[1]), duplicate);
  for (const [i, axis] of second.shape.entries()) {
    assert.deepEqual(await post(url, { ...second, motif: first.motif.with(i, second.motif[i]) }), duplicate);
    assert.deepEqual(await post(url, { ...second, shape: first.shape.with(i, axis) }), duplicate);
  }
  for (const view of ["desktop", "mobile"]) {
    const recolored = capture(view, false, 64);
    assert.notEqual(recolored, first[view]);
    assert.deepEqual(await post(url, { ...second, [view]: recolored }), duplicate);
  }
  const shape = [...first.shape.slice(0, 2), ...second.shape.slice(2)];
  assert.equal((await post(url, { ...second, shape }, tokens[1])).status, 201);
});

test("two registry processes claiming one design share a single SQLite winner", async (t) => {
  const { database, url } = await fixture(t);
  const cli = fileURLToPath(new URL("../skills/art-ui/scripts/registry.mjs", import.meta.url));
  const child = spawn(process.execPath, [cli], {
    env: { ART_UI_REGISTRY_DB: database, ART_UI_REGISTRY_TOKENS: tokens.join(","), PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  try {
    const lines = createInterface({ input: child.stdout });
    const { value } = await lines[Symbol.asyncIterator]().next();
    assert.match(value, /listening on 127\.0\.0\.1:\d+$/);
    const peer = "http://" + value.split(" ").at(-1);
    const results = await Promise.all([post(url, first), post(peer, first, tokens[1])]);
    assert.deepEqual(results.map((result) => result.status).sort(), [201, 409]);
    const db = new DatabaseSync(database, { readOnly: true });
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM claims").get().n, 1);
    db.close();
  } finally {
    if (child.kill()) await once(child, "exit");
  }
});

test("a missing registry cannot reset history and a restart still blocks repeats", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "registry-restart-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const database = join(dir, "history.sqlite");
  assert.throws(() => createRegistry({ database, tokens }), /ENOENT/);
  initializeRegistry(database);
  const original = createRegistry({ database, tokens });
  original.listen(0, "127.0.0.1");
  await once(original, "listening");
  assert.equal((await post("http://127.0.0.1:" + original.address().port, first)).status, 201);
  await new Promise((resolve) => original.close(resolve));
  assert.throws(() => initializeRegistry(database), /EEXIST/);
  const restarted = createRegistry({ database, tokens });
  restarted.listen(0, "127.0.0.1");
  await once(restarted, "listening");
  const url = "http://127.0.0.1:" + restarted.address().port;
  try {
    assert.equal((await post(url, first, tokens[1])).status, 409);
    rmSync(database);
    assert.equal((await fetch(url + "/health")).status, 503);
    assert.equal((await post(url, second)).status, 503);
  } finally {
    await new Promise((resolve) => restarted.close(resolve));
  }
});
