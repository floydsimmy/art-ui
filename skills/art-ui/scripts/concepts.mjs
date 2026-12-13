export const axes = ["composition", "focus", "interaction", "sequence"];

export function fields(object, keys, label, max = 4000) {
  if (!object || typeof object !== "object" || Array.isArray(object)) {
    throw new TypeError("Expected an object for " + label);
  }
  return Object.fromEntries(
    keys.map((key) => {
      const value = object[key];
      if (typeof value !== "string" || !value.trim() || value.length > max) {
        throw new TypeError(label + "." + key + " must be text between 1 and " + max + " characters");
      }
      return [key, value.trim()];
    }),
  );
}

export function validateConcepts(concepts) {
  if (!Array.isArray(concepts) || concepts.length !== 3) {
    throw new TypeError("Supply three competing concepts");
  }
  return concepts.map((concept, index) => {
    const label = "concepts[" + index + "]";
    const body = fields(concept, ["idea", "opening", "action", "narrow", "recovery"], label);
    const shape = fields(concept.shape, axes, label + ".shape", 96);
    for (const key of axes) {
      if (!/[\p{L}\p{N}]/u.test(shape[key])) throw new TypeError("Describe " + label + ".shape." + key);
    }
    return { ...body, shape };
  });
}

// Normalize mechanical variations only. Semantic comparisons belong to the critic.
export function normalize(value) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function validateReview(review) {
  const text = fields(review, ["reason", "risk", "lesson"], "review");
  if (review.choice !== null && ![0, 1, 2].includes(review.choice)) {
    throw new TypeError("review.choice must be 0, 1, 2 or null");
  }
  if (text.lesson.length > 320) throw new TypeError("Keep review.lesson within 320 characters");
  return review.choice === null
    ? { choice: null, ...text }
    : { choice: review.choice, ...text, motif: validateMotif(review.motif) };
}

// Classify the chosen design only after ideation. Describe relationships, not components.
export const grammar = {
  mark: "text number glyph point line bar area image object map cell path field frame",
  encoding:
    "length size position distance angle order rhythm sequence density alignment shape nesting connection contrast repetition motion",
  relation:
    "overlap difference change part-whole identity progress grouping hierarchy ranking adjacency correspondence continuity choice dependency distance distribution",
  arrangement:
    "parallel stacked opposed inline centered radial scattered gridded branching layered sequential continuous split surrounding anchored",
};

export function validateMotif(motif) {
  const result = fields(motif, Object.keys(grammar), "review.motif", 32);
  for (const [key, options] of Object.entries(grammar)) {
    if (!options.split(" ").includes(result[key])) throw new Error("Use one " + key + " from " + options);
  }
  return result;
}
