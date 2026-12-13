import data from "../skills/art-ui/data/icons.json" with { type: "json" };

/** Exact system SVGs, keyed by weight and upstream filename stem. */
export const systemIcons: Readonly<Partial<Record<string, string>>> = Object.freeze(data);
