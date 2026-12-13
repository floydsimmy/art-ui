import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { openSync, closeSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { validateFingerprint, visuallySimilar } from "./visual.mjs";

const maxBytes = 16 * 1024;
const digest = (value) => createHash("sha256").update(value).digest();

function validHashes(values) {
  return (
    Array.isArray(values) &&
    values.length === 4 &&
    values.every((hash) => typeof hash === "string" && /^[a-f0-9]{64}$/.test(hash))
  );
}

function collision(db, { shape, motif, desktop, mobile }) {
  for (const row of db.prepare("SELECT a,b,c,d,motif,desktop,mobile FROM claims").iterate()) {
    const prior = JSON.parse(row.motif);
    if (!validHashes(prior)) throw new Error("Invalid stored motif");
    if (
      prior.filter((hash, i) => hash === motif[i]).length >= 3 ||
      [row.a, row.b, row.c, row.d].filter((hash, i) => hash === shape[i]).length >= 3 ||
      (desktop && (visuallySimilar(desktop, row.desktop) || visuallySimilar(mobile, row.mobile)))
    )
      return true;
  }
  return false;
}

function claim(db, input) {
  const { shape, motif, desktop, mobile } = input;
  // Serialize the comparison and insert even when several processes serve the same file.
  db.exec("BEGIN IMMEDIATE");
  try {
    if (collision(db, input)) return null;
    const id = randomUUID();
    db.prepare("INSERT INTO claims (id,a,b,c,d,motif,desktop,mobile) VALUES (?,?,?,?,?,?,?,?)").run(
      id,
      ...shape,
      JSON.stringify(motif),
      desktop,
      mobile,
    );
    db.exec("COMMIT");
    return id;
  } finally {
    if (db.isTransaction) db.exec("ROLLBACK");
  }
}

function validatePath(database) {
  if (typeof database !== "string" || !database.trim() || database === ":memory:") {
    throw new Error("Set ART_UI_REGISTRY_DB to a persistent SQLite file path");
  }
}

export function initializeRegistry(database) {
  validatePath(database);
  closeSync(openSync(database, "wx", 0o600));
  const db = new DatabaseSync(database);
  try {
    db.exec(`CREATE TABLE claims (
      id TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT NOT NULL, c TEXT NOT NULL, d TEXT NOT NULL,
      motif TEXT NOT NULL UNIQUE, desktop TEXT NOT NULL, mobile TEXT NOT NULL
    ) STRICT;`);
  } finally {
    db.close();
  }
}

export function createRegistry({ database, tokens }) {
  validatePath(database);
  if (
    !Array.isArray(tokens) ||
    !tokens.length ||
    new Set(tokens).size !== tokens.length ||
    tokens.some((token) => typeof token !== "string" || !/^[!-~]{32,}$/.test(token))
  ) {
    throw new Error("Set distinct ART_UI_REGISTRY_TOKENS of at least 32 characters each");
  }
  const keys = tokens.map(digest);
  // Never bootstrap an empty registry on a missing or incorrectly mounted volume.
  const volume = statSync(database);
  const db = new DatabaseSync(database);
  function requireStorage() {
    const file = statSync(database);
    if (file.dev !== volume.dev || file.ino !== volume.ino) throw new Error("Registry storage changed");
    db.prepare("SELECT id,a,b,c,d,motif,desktop,mobile FROM claims LIMIT 1").get();
  }
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    requireStorage();
  } catch (error) {
    db.close();
    throw error;
  }

  const server = createServer(
    {
      headersTimeout: 5000,
      requestTimeout: 10000,
      connectionsCheckingInterval: 1000,
      maxHeaderSize: 8192,
    },
    (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      const reply = (status, data) => {
        if (status >= 400) res.setHeader("Connection", "close");
        res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
      };
      if (req.method === "GET" && req.url === "/health") {
        try {
          requireStorage();
          return res.writeHead(200).end();
        } catch {
          return res.writeHead(503).end();
        }
      }
      const preview = req.url === "/v1/check";
      if (req.method !== "POST" || (!preview && req.url !== "/v1/claim"))
        return reply(404, { error: "not_found" });

      const auth = req.headersDistinct.authorization;
      const bearer = auth?.length === 1 && /^Bearer ([!-~]+)$/i.exec(auth[0]);
      const presented = bearer && digest(bearer[1]);
      if (!presented || !keys.some((key) => timingSafeEqual(key, presented))) {
        return reply(401, { error: "unauthorized" });
      }
      if (Number(req.headers["content-length"]) > maxBytes) return reply(413, { error: "too_large" });
      const chunks = [];
      let size = 0;
      req.on("data", (chunk) => {
        if (res.writableEnded) return;
        size += chunk.length;
        if (size > maxBytes) return reply(413, { error: "too_large" });
        chunks.push(chunk);
      });
      req.on("end", () => {
        if (res.writableEnded || res.destroyed) return;
        let input;
        try {
          input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
          const { shape, motif, desktop, mobile } = input;
          if (Object.keys(input).length !== (preview ? 2 : 4) || !validHashes(motif) || !validHashes(shape)) {
            return reply(400, { error: "invalid" });
          }
          if (!preview) {
            validateFingerprint(desktop, "desktop");
            validateFingerprint(mobile, "mobile");
          }
        } catch {
          return reply(400, { error: "invalid" });
        }
        try {
          requireStorage();
          if (preview)
            return collision(db, input)
              ? reply(409, { error: "duplicate" })
              : reply(200, { available: true });
          const id = claim(db, input);
          if (id === null) return reply(409, { error: "duplicate" });
          reply(201, { id });
        } catch {
          reply(503, { error: "unavailable" });
        }
      });
    },
  );
  server.maxConnections = 128;
  server.on("close", () => db.close());
  return server;
}

if (import.meta.main && process.argv[2] === "init") {
  initializeRegistry(process.env.ART_UI_REGISTRY_DB);
  console.log("Created Art UI registry");
} else if (import.meta.main) {
  const server = createRegistry({
    database: process.env.ART_UI_REGISTRY_DB,
    tokens: process.env.ART_UI_REGISTRY_TOKENS?.split(",").map((token) => token.trim()),
  });
  server.listen(Number(process.env.PORT ?? 4317), process.env.HOST || "127.0.0.1", () => {
    const { address, port } = server.address();
    console.log(`Art UI registry listening on ${address}:${port}`);
  });
}
