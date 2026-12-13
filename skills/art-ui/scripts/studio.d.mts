export interface Shape {
  composition: string;
  focus: string;
  interaction: string;
  sequence: string;
}
export interface Concept {
  shape: Shape;
  idea: string;
  opening: string;
  action: string;
  narrow: string;
  recovery: string;
}
export type Proposals = [Concept, Concept, Concept];
export interface UX {
  decision: string;
  evidence: string;
  constraints: string;
}
export interface Content {
  material: string;
  copy: string;
  exception: string;
}
export type Motif = Record<"mark" | "encoding" | "relation" | "arrangement", string>;
export interface Review {
  motif?: Motif;
  choice: 0 | 1 | 2 | null;
  reason: string;
  risk: string;
  lesson: string;
}
export interface DesignRecord {
  id: string;
  motif: Motif;
  shapes: [Shape, Shape, Shape];
  choice: 0 | 1 | 2;
  lesson: string;
  status: "draft" | "registered" | "duplicate";
  feedback: string | null;
  receipt: string | null;
}
export interface Conflict {
  index: number;
  prior: string;
  otherIndex: number;
  matches: (keyof Shape)[];
  sameOpening?: true;
}
export interface Direction {
  ux: UX;
  content: Content;
}
export interface Draft extends Direction {
  id: string;
  status: "draft";
  concept: Concept;
  review: Review & { choice: 0 | 1 | 2; motif: Motif };
}
export type Receipt = { id: string; status: "registered"; receipt: string };
export type Screens = { desktop: Uint8Array; mobile: Uint8Array };
export type Context = { brief: string; exploration: string; history: DesignRecord[] };
export type AgentRequest = { instructions: string } & (
  | { role: "art_ux" | "art_content"; input: Context }
  | {
      role: "art_direction";
      input: Context &
        Direction & {
          revision?: { concepts: Proposals; conflicts: Conflict[] } | { concepts: Proposals; review: Review };
        };
    }
  | { role: "art_critique"; input: Context & Direction & { concepts: Proposals; grammar: Motif } }
);
export type RunAgent = (request: AgentRequest) => Promise<unknown>;
export declare const designAgents: Readonly<Record<AgentRequest["role"], string>>;
export declare function createDesignStudio(options?: {
  projectRoot?: string;
  stateDir?: string;
  registryUrl?: string;
  token?: string;
}): {
  history(): DesignRecord[];
  check(concepts: Proposals): Conflict[];
  record(input: Direction & { concepts: Proposals; review: Review }): Draft;
  generate(brief: string, runAgent: RunAgent): Promise<Draft>;
  feedback(id: string, note: string): void;
  preflight(id: string): Promise<{ id: string; status: "draft" }>;
  claim(id: string, screens: Screens): Promise<Receipt>;
  build(
    brief: string,
    runAgent: RunAgent,
    render: (draft: Draft) => Promise<Screens>,
  ): Promise<Omit<Draft, "status"> & Receipt>;
  close(): void;
};
type Size = { width: number; height: number };
export declare function captureDesign(
  page: {
    viewportSize(): Size | null;
    setViewportSize(size: Size): Promise<void>;
    evaluate(callback: () => Promise<void>): Promise<void>;
    screenshot(options: {
      type: "png";
      scale: "css";
      animations: "disabled";
      fullPage: false;
    }): Promise<Uint8Array>;
  },
  ready: (view: keyof Screens) => Promise<void>,
): Promise<Screens>;
