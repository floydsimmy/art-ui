import data from "../skills/art-ui/data/catalog.json" with { type: "json" };

export interface GalleryPage {
  name: string;
  path: string;
  category: string;
  description: string;
  status?: "stable" | "beta";
  exports?: readonly string[];
  propTypes?: readonly string[];
  import?: string;
  imports: readonly string[];
  wide?: boolean;
  guidelines?: { do?: readonly string[]; dont?: readonly string[] };
  demos: readonly {
    id: string;
    title: string;
    description?: string;
    line: number;
    fill?: boolean;
    depth?: number;
  }[];
}

export interface SharedModule {
  name: string;
  path: string;
  exports: readonly string[];
  pages: readonly string[];
  slots: readonly string[];
  guidance: readonly { kind: "do" | "dont"; text: string; line: number }[];
  props: Readonly<Partial<Record<string, string>>>;
  variants: Readonly<Partial<Record<string, string>>>;
  tests: readonly string[];
}

export interface Feature {
  name: string;
  path: string;
  views: number;
  /** Files in an explicit mobile directory. */
  mobile: number;
  guides: readonly string[];
  /** Distinct indexed TSX files containing each direct shared JSX reference. */
  uses: Readonly<Partial<Record<string, number>>>;
}

export interface Catalog {
  revision: string;
  counts: Readonly<Record<"gallery" | "demos" | "modules" | "publicExports" | "features" |
    "webTsx" | "webStylesheets" | "systemIcons" | "themes" | "webRules" | "checks" | "indexedFiles", number>>;
  gallery: readonly GalleryPage[];
  modules: readonly SharedModule[];
  features: readonly Feature[];
  publicApi: Readonly<Partial<Record<string, { module: string; typeOnly: boolean }>>>;
}

export const catalog: Catalog = data as Catalog;
