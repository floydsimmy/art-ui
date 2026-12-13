import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { exploration } from "./exploration.mjs";
import { axes, grammar, fields, normalize, validateConcepts, validateReview } from "./concepts.mjs";

export const designAgents = Object.freeze(
  Object.fromEntries(
    ["art_ux", "art_content", "art_direction", "art_critique"].map((role) => {
      const definition = readFileSync(new URL("../agents/" + role + ".toml", import.meta.url), "utf8");
      const instructions = definition.match(/developer_instructions = '''([\s\S]+?)'''/u)?.[1].trim();
      if (!instructions) throw new Error("Missing instructions for " + role);
      return [role, instructions];
    }),
  ),
);

function hash(input) {
  return createHash("sha256").update(input).digest("hex");
}

function repeatedMotif(past, motif) {
  return past.some((row) => Object.keys(grammar).filter((k) => row.motif[k] === motif[k]).length >= 3);
}

function compare(concepts, past) {
  const conflicts = [];
  const previous = past.flatMap(({ id, shapes }) => shapes.map((shape, index) => ({ id, index, shape })));
  for (const [index, concept] of concepts.entries()) {
    for (const prior of previous) {
      const matches = axes.filter((key) => normalize(concept.shape[key]) === normalize(prior.shape[key]));
      const sameOpening = prior.opening && normalize(concept.opening) === normalize(prior.opening);
      if (matches.length >= 3 || sameOpening) {
        conflicts.push({
          index,
          prior: prior.id ?? "current",
          otherIndex: prior.index,
          matches,
          ...(sameOpening && { sameOpening: true }),
        });
      }
    }
    previous.push({ index, shape: concept.shape, opening: concept.opening });
  }
  return conflicts;
}

export function createDesignStudio({
  projectRoot = process.cwd(),
  stateDir = process.env.ART_UI_STATE_DIR || join(homedir(), ".local", "state", "art-ui"),
  registryUrl = process.env.ART_UI_REGISTRY_URL,
  token = process.env.ART_UI_REGISTRY_TOKEN,
} = {}) {
  const project = hash(realpathSync(projectRoot));
  mkdirSync(stateDir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(stateDir, "designs.sqlite"));
  db.exec(`PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS designs (
      id TEXT PRIMARY KEY, project TEXT NOT NULL, shapes TEXT NOT NULL, choice INTEGER NOT NULL,
      motif TEXT NOT NULL, lesson TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', receipt TEXT, feedback TEXT
    );
    CREATE INDEX IF NOT EXISTS by_project ON designs(project);`);
  const rows = db.prepare(
    "SELECT id, shapes, choice, motif, lesson, status, feedback, receipt FROM designs WHERE project=? ORDER BY rowid DESC",
  );
  function history() {
    return rows
      .all(project)
      .map((row) => ({ ...row, shapes: JSON.parse(row.shapes), motif: JSON.parse(row.motif) }));
  }

  function record(input) {
    const ux = fields(input.ux, ["decision", "evidence", "constraints"], "ux");
    const content = fields(input.content, ["material", "copy", "exception"], "content");
    const concepts = validateConcepts(input.concepts);
    const review = validateReview(input.review);
    if (review.choice === null) throw new Error("Critique requires rework. " + review.reason);
    const id = randomUUID();
    db.exec("BEGIN IMMEDIATE");
    try {
      const past = history();
      const motif = JSON.stringify(review.motif);
      if (repeatedMotif(past, review.motif))
        throw new Error("Repeated visual relationship. Design a different concept.");
      const conflicts = compare(concepts, past);
      if (conflicts.length)
        throw new Error("Repeated concept. Rework the structure. " + JSON.stringify(conflicts));
      const shapes = JSON.stringify(concepts.map((c) => c.shape));
      db.prepare("INSERT INTO designs (id,project,shapes,choice,motif,lesson) VALUES (?,?,?,?,?,?)").run(
        id,
        project,
        shapes,
        review.choice,
        motif,
        review.lesson,
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return { id, status: "draft", ux, content, concept: concepts[review.choice], review };
  }

  async function generate(brief, runAgent) {
    if (typeof brief !== "string" || !brief.trim()) throw new TypeError("Supply a design brief");
    const past = history();
    const context = { brief, exploration: exploration(), history: past.slice(0, 12) };
    const run = (role, input) =>
      runAgent({ role, instructions: designAgents[role], input: structuredClone(input) });
    const [uxDraft, contentDraft] = await Promise.all([run("art_ux", context), run("art_content", context)]);
    const ux = fields(uxDraft, ["decision", "evidence", "constraints"], "ux");
    const content = fields(contentDraft, ["material", "copy", "exception"], "content");
    let revision;
    for (let round = 0; round < 3; round++) {
      const proposal = await run("art_direction", { ...context, ux, content, revision });
      const concepts = validateConcepts(proposal.concepts);
      const conflicts = compare(concepts, past);
      if (conflicts.length) {
        revision = { concepts, conflicts };
        continue;
      }
      const review = validateReview(
        await run("art_critique", { ...context, ux, content, concepts, grammar }),
      );
      if (review.choice !== null && repeatedMotif(past, review.motif)) {
        revision = {
          concepts,
          review: {
            ...review,
            choice: null,
            reason: "The central visual relationship has already been used.",
          },
        };
        continue;
      }
      if (review.choice !== null) return record({ ux, content, concepts, review });
      revision = { concepts, review };
    }
    throw new Error(
      "No distinct concept passed review in three rounds. " +
        (revision.review?.reason ?? JSON.stringify(revision.conflicts)),
    );
  }

  async function submit(id, screens) {
    const row = db
      .prepare("SELECT shapes,choice,motif,status FROM designs WHERE project=? AND id=?")
      .get(project, id);
    if (row?.status !== "draft") throw new Error("A pending draft from this project is required");
    if (!registryUrl || !token || token.trim().length < 32)
      throw new Error("Shared registry and access token required. Design is unverified.");
    const url = new URL(registryUrl);
    if (
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      (url.protocol !== "https:" &&
        !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
    ) {
      throw new Error("Use an HTTPS registry origin or loopback HTTP for local testing");
    }
    const shape = JSON.parse(row.shapes)[row.choice];
    const motif = JSON.parse(row.motif);
    const payload = {
      shape: axes.map((key) => hash(key + ":" + normalize(shape[key]))),
      motif: Object.keys(grammar).map((key) => hash(key + ":" + motif[key])),
    };
    if (screens) {
      const { visualFingerprint } = await import("./visual.mjs");
      payload.desktop = visualFingerprint(screens.desktop, "desktop");
      payload.mobile = visualFingerprint(screens.mobile, "mobile");
    }
    const response = await fetch(new URL(screens ? "/v1/claim" : "/v1/check", url), {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(payload),
    });
    if (response.status === 409) {
      db.prepare("UPDATE designs SET status='duplicate' WHERE project=? AND id=? AND status='draft'").run(
        project,
        id,
      );
      throw new Error("Duplicate design. Delivery blocked. Develop a new structure and render it again.");
    }
    if (!screens && response.status === 200 && (await response.json()).available === true) {
      return { id, status: "draft" };
    }
    if (!screens || response.status !== 201)
      throw new Error("Registry returned HTTP " + response.status + ". Delivery blocked.");
    const { id: receipt } = await response.json();
    if (
      typeof receipt !== "string" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(receipt)
    ) {
      throw new Error("Invalid registry receipt. Delivery blocked.");
    }
    const result = db
      .prepare(
        "UPDATE designs SET status='registered', receipt=? WHERE project=? AND id=? AND status='draft'",
      )
      .run(receipt, project, id);
    if (!result.changes) throw new Error("Draft changed while registering. Delivery blocked.");
    return { id, status: "registered", receipt };
  }

  async function claim(id, screens) {
    if (!screens) throw new Error("Both screenshots are required for a claim");
    return submit(id, screens);
  }

  return {
    history,
    record,
    generate,
    claim,
    preflight(id) {
      return submit(id);
    },
    check(concepts) {
      return compare(validateConcepts(concepts), history());
    },
    feedback(id, note) {
      const feedback = fields({ note }, ["note"], "feedback", 320).note;
      const result = db
        .prepare("UPDATE designs SET feedback=? WHERE project=? AND id=?")
        .run(feedback, project, id);
      if (!result.changes) throw new Error("Unknown design in this project");
    },
    async build(brief, runAgent, render) {
      const draft = await generate(brief, runAgent);
      await submit(draft.id);
      const evidence = await render(structuredClone(draft));
      const registration = await claim(draft.id, evidence);
      return { ...draft, ...registration };
    },
    close() {
      db.close();
    },
  };
}

// Use an isolated, trusted Playwright page displaying the actual staged build.
export async function captureDesign(page, ready) {
  const initial = page.viewportSize();
  const screens = {};
  try {
    for (const [view, width, height] of [
      ["desktop", 1440, 900],
      ["mobile", 390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await ready(view);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          Array.from(document.images)
            .filter((image) => image.loading !== "lazy" || image.getBoundingClientRect().top < innerHeight)
            .map((image) => image.decode()),
        );
      });
      screens[view] = await page.screenshot({
        type: "png",
        scale: "css",
        animations: "disabled",
        fullPage: false,
      });
    }
    return screens;
  } finally {
    if (initial) await page.setViewportSize(initial);
  }
}
