"use client";
import { createContext, useContext, type ComponentProps, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Theme } from "../index.js";

export type ArtTokens = Partial<
  Record<
    | "background"
    | "foreground"
    | "muted"
    | "muted-foreground"
    | "primary"
    | "primary-foreground"
    | "border"
    | "input"
    | "ring"
    | "font-sans",
    string
  >
>;
type Scope = { theme: Theme; tokens: ArtTokens; dir?: "ltr" | "rtl" | "auto" };
const Context = createContext<Scope>({ theme: "light", tokens: {} });

export type ArtProviderProps = Omit<ComponentProps<"div">, "dir"> & Partial<Scope>;

export function ArtProvider({ theme, tokens, dir, style, ...props }: ArtProviderProps) {
  const parent = useContext(Context);
  const scope = {
    theme: theme ?? parent.theme,
    dir: dir ?? parent.dir,
    tokens: { ...parent.tokens, ...tokens },
  };
  const variables = Object.fromEntries(Object.entries(scope.tokens).map(([k, v]) => ["--ui-" + k, v]));
  return (
    <Context value={scope}>
      <div
        {...props}
        data-art-react={scope.theme}
        dir={scope.dir}
        style={{ ...variables, ...style } as CSSProperties}
      />
    </Context>
  );
}

export function ArtPortal({ container, ...props }: ArtProviderProps & { container: Element | null }) {
  return container && createPortal(<ArtProvider {...props} />, container);
}
