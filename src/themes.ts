import data from "../skills/art-ui/data/presets.json" with { type: "json" };
import { themeVariables, type Theme, type Token } from "./index.js";

export interface ThemePreset {
  readonly name: string;
  readonly mode: Theme;
  readonly tokens: Readonly<Record<string, string>>;
  readonly accentInk: string;
  readonly accentStateMix: string;
}

export const themePresets: readonly ThemePreset[] = Object.freeze(data.map(preset =>
  Object.freeze({ ...preset, tokens: Object.freeze(preset.tokens) }) as ThemePreset
));

export type PresetToken = Token | "inline-code" | "priority-urgent" | "accent-ink" | "accent-state-mix"
  | `task-status-${"not-started" | "in-progress" | "in-review" | "completed" | "canceled"}`;

export function presetVariables(name: string, overrides: Partial<Record<PresetToken, string>> = {}) {
  const preset = themePresets.find(item => item.name === name);
  if (!preset) throw new RangeError("Unknown Macro preset " + name);
  const vars = themeVariables(preset.mode);
  for (const [key, value] of Object.entries(preset.tokens)) {
    vars[`--art-${key}`] = value.replaceAll("var(--color-", "var(--art-")
      .replaceAll("var(--layer-", "var(--art-layer-");
  }
  vars["--art-accent-ink"] = preset.accentInk;
  vars["--art-accent-state-mix"] = preset.accentStateMix;
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) vars[`--art-${key}`] = value;
  }
  return vars;
}
