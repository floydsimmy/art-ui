import { palettes } from "./palettes.js";

export { palettes };
export const macroRevision = "8d27174a725df4d697d1ea607f7533f270637d39";
export type Theme = keyof typeof palettes;
export type Token = keyof typeof palettes.light;
export type Overrides = Partial<Record<Token, string>>;

export function themeVariables(theme: Theme, overrides: Overrides = {}) {
  const defaults = palettes[theme];
  if (!Object.hasOwn(palettes, theme)) throw new RangeError("Unknown theme");
  const variables: Record<string, string> = {};
  for (const [name, value] of Object.entries(defaults)) {
    variables[`--art-${name}`] = overrides[name as Token] ?? value;
  }
  return variables;
}

export type Depth = 0 | 1 | 2 | 3 | 4;

export function layerDepth(parent?: Depth, explicit?: Depth): Depth {
  if (explicit !== undefined) return explicit;
  if (parent === undefined) return 2;
  return Math.min(4, parent + 1) as Depth;
}

export const controlHeights = Object.freeze({ xs: 24, sm: 28, md: 32, lg: 40, xl: 48 });
export const actionVariants = Object.freeze({
  confirm: "primary",
  submit: "primary",
  send: "primary",
  launcher: "secondary",
  cardAction: "secondary",
  rowDecision: "secondary",
  cardUtility: "ghost",
  dismiss: "ghost",
  back: "ghost",
  propertyRemoval: "danger-ghost",
  themeEmphasis: "accent",
} as const);
export type ActionRole = keyof typeof actionVariants;
export type ActionVariant = (typeof actionVariants)[ActionRole];

export function actionAttributes(
  role: ActionRole,
  size: keyof typeof controlHeights = "md",
  overrides: Partial<Record<ActionRole, ActionVariant>> = {},
) {
  return {
    "data-art-variant": overrides[role] ?? actionVariants[role],
    "data-art-size": size,
    ...(role === "send" && { "data-art-finish": "flat" }),
  };
}
