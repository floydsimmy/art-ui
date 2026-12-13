import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const views = {
  desktop: { width: 1440, height: 900, columns: 24, rows: 15 },
  mobile: { width: 390, height: 844, columns: 12, rows: 26 },
};

function dimensions(viewport) {
  if (typeof viewport !== "string" || !Object.hasOwn(views, viewport)) {
    throw new TypeError("Expected desktop or mobile viewport");
  }
  return views[viewport];
}

// Store only an exact hash and two four-bit edge densities per region. Empty
// space contributes no match. Very sparse screens need more visual evidence.
function checkCoverage(edges) {
  let populated = 0;
  for (const cell of edges) {
    if ((cell >> 4) + (cell & 15) >= 4) populated++;
  }
  if (populated < edges.length * 0.05) throw new Error("Screenshot is blank or too sparse to compare");
}

export function visualFingerprint(pngBuffer, viewport) {
  const { width, height, columns, rows } = dimensions(viewport);
  if (pngBuffer instanceof Uint8Array && !Buffer.isBuffer(pngBuffer)) pngBuffer = Buffer.from(pngBuffer);
  // Reject oversized dimensions before decoding. Browser screenshots are non-interlaced.
  if (
    !Buffer.isBuffer(pngBuffer) ||
    pngBuffer.length < 45 ||
    pngBuffer.length > 12 * 1024 * 1024 ||
    pngBuffer.readBigUInt64BE() !== 0x89504e470d0a1a0an ||
    pngBuffer.readUInt32BE(8) !== 13 ||
    pngBuffer.toString("latin1", 12, 16) !== "IHDR" ||
    pngBuffer[28] !== 0 ||
    pngBuffer.toString("latin1", pngBuffer.length - 8, pngBuffer.length - 4) !== "IEND"
  ) {
    throw new TypeError("Expected a non-interlaced PNG screenshot");
  }
  if (pngBuffer.readUInt32BE(16) !== width || pngBuffer.readUInt32BE(20) !== height) {
    throw new RangeError(`Expected ${viewport} screenshot at ${width}x${height}`);
  }
  const { PNG } = createRequire(import.meta.url)("pngjs");
  const { data } = PNG.sync.read(pngBuffer);
  const counts = new Float64Array(columns * rows * 2);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);
      // Normalize transparency onto white so invisible RGB bytes cannot distinguish two renders.
      if (data[i + 3] !== 255) {
        for (let c = i; c < i + 3; c++) {
          data[c] = 255 - Math.round(((255 - data[c]) * data[i + 3]) / 255);
        }
        data[i + 3] = 255;
      }
      for (let axis = 0; axis < 2; axis++) {
        if (axis === 0 ? !x : !y) continue;
        const j = i - (axis === 0 ? 4 : 4 * width);
        // Ignore direction of contrast and its strength above a modest threshold.
        if (
          Math.max(
            Math.abs(data[i] - data[j]),
            Math.abs(data[i + 1] - data[j + 1]),
            Math.abs(data[i + 2] - data[j + 2]),
          ) < 16
        )
          continue;
        // Bilinear weights avoid sudden changes as a feature crosses a cell boundary.
        const u = ((x + 0.5) * columns) / width - 0.5;
        const v = ((y + 0.5) * rows) / height - 0.5;
        for (let row = Math.floor(v); row <= Math.floor(v) + 1; row++) {
          for (let col = Math.floor(u); col <= Math.floor(u) + 1; col++) {
            if (row < 0 || col < 0 || row >= rows || col >= columns) continue;
            counts[(row * columns + col) * 2 + axis] += (1 - Math.abs(u - col)) * (1 - Math.abs(v - row));
          }
        }
      }
    }
  }
  const edges = Buffer.alloc(columns * rows);
  for (let i = 0; i < counts.length; i++) {
    const side = i % 2 ? width / columns : height / rows;
    // Square root limits the influence of dense text and texture.
    const level = Math.min(15, Math.round(6 * Math.sqrt(counts[i] / side)));
    edges[i >> 1] |= i % 2 ? level : level << 4;
  }
  checkCoverage(edges);
  const sha256 = createHash("sha256").update(data).digest("hex");
  return JSON.stringify({ v: 1, viewport, sha256, edges: edges.toString("base64") });
}

function decode(value) {
  if (typeof value !== "string" || value.length > 650) throw new TypeError("Invalid visual fingerprint");
  const parsed = JSON.parse(value);
  const { rows, columns } = dimensions(parsed?.viewport);
  const { v, viewport, sha256, edges } = parsed;
  if (
    v !== 1 ||
    typeof sha256 !== "string" ||
    !/^[a-f0-9]{64}$/.test(sha256) ||
    typeof edges !== "string" ||
    JSON.stringify({ v, viewport, sha256, edges }) !== value
  )
    throw new TypeError("Invalid visual fingerprint");
  const grid = Buffer.from(edges, "base64");
  if (grid.length !== rows * columns || grid.toString("base64") !== edges) {
    throw new TypeError("Invalid visual fingerprint grid");
  }
  checkCoverage(grid);
  return { viewport, sha256, grid };
}

export function validateFingerprint(value, viewport) {
  if (decode(value).viewport !== viewport) throw new TypeError("Invalid visual fingerprint viewport");
}

function similarity(left, right, cells) {
  let product = 0,
    normA = 0,
    normB = 0;
  for (let i = 0; i < cells * 2; i++) {
    const shift = i % 2 ? 0 : 4;
    const x = (left[i >> 1] >> shift) & 15;
    const y = (right[i >> 1] >> shift) & 15;
    product += x * y;
    normA += x * x;
    normB += y * y;
  }
  return product / Math.sqrt(normA * normB);
}

function occupiedRows(grid, columns) {
  const rows = new Set();
  grid.forEach((cell, i) => {
    if (cell >> 4 >= 5 || (cell & 15) >= 5) rows.add(Math.floor(i / columns));
  });
  return [...rows];
}

// Cosine similarity discounts global contrast and text density. Texture-heavy
// pages can collide, and large reflows can hide shared structure.
export function visuallySimilar(a, b) {
  const left = decode(a);
  const right = decode(b);
  if (left.viewport !== right.viewport) throw new TypeError("Mismatched fingerprint viewports");
  if (left.sha256 === right.sha256 || similarity(left.grid, right.grid, left.grid.length) >= 0.82)
    return true;

  // Different record counts can leave one screen half empty. Compare the
  // shared area above the last partial row, requiring more than a common header.
  const { columns } = dimensions(left.viewport);
  const rowsA = occupiedRows(left.grid, columns);
  const rowsB = occupiedRows(right.grid, columns);
  if (!rowsA.length || !rowsB.length || Math.abs(rowsA.at(-1) - rowsB.at(-1)) < 3) return false;
  const end = Math.min(rowsA.at(-1), rowsB.at(-1));
  const overlap = rowsA.filter((row) => row < end && rowsB.includes(row));
  return overlap.length >= 5 && similarity(left.grid, right.grid, end * columns) >= 0.87;
}
