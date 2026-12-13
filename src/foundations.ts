import data from "../skills/art-ui/data/foundations.json" with { type: "json" };

/** Authored declarations and at-rules in source order, before Tailwind expansion.
 * Context lists ancestors from the outermost rule to the immediate parent.
 * Keep repeated names. Their theme and media conditions can differ.
 */
export interface Foundation {
  readonly name: string;
  readonly context: readonly string[];
  readonly value: string;
  readonly path: string;
  readonly line: number;
}

export const foundations: readonly Foundation[] = data;
