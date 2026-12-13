import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArtProvider, Button, Input, Switch, SwitchThumb, Label, CodeBlock } from "art-ui/react";
import { createAgent } from "art-ui/agent";
import { examples } from "./examples.js";

declare const __PAGES__: Record<string, { snippet: string; summary: string; api: string }>;
const pages = __PAGES__;
const agent = createAgent();
function Gallery() {
  const [name, select] = useState(location.hash.slice(1));
  const [dark, setDark] = useState(false);
  const [search, filter] = useState("");
  const [copied, setCopied] = useState("");
  const [actions, inspect] = useState("");
  useEffect(() => {
    const change = () => {
      select(location.hash.slice(1));
      setCopied("");
      inspect("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const current = (Object.hasOwn(examples, name) ? name : "Button") as keyof typeof examples;
  const Preview = examples[current];
  const { snippet, summary, api } = pages[current];
  return (
    <ArtProvider theme={dark ? "dark" : "light"}>
      <div className="gallery">
        <nav aria-label="Components">
          <h2>Art UI</h2>
          <Input
            placeholder="Find a component"
            aria-label="Find a component"
            value={search}
            onValueChange={filter}
          />
          <div>
            {Object.keys(examples)
              .filter((n) => n.toLowerCase().includes(search.toLowerCase()))
              .map((n) => (
                <a key={n} href={"#" + n} aria-current={current === n ? "page" : undefined}>
                  {n}
                </a>
              ))}
          </div>
        </nav>
        <main>
          <header>
            <h1>{current}</h1>
            <Label>
              <Switch checked={dark} onCheckedChange={setDark}>
                <SwitchThumb />
              </Switch>
              Dark mode
            </Label>
          </header>
          <p>{summary}</p>
          <section className="preview" aria-label="Preview" data-example={current}>
            <Preview />
          </section>
          <header>
            <h2>Usage</h2>
            <Button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(snippet);
                  setCopied("Copied");
                } catch {
                  setCopied("Select code to copy");
                }
              }}
            >
              {copied || "Copy code"}
            </Button>
          </header>
          <CodeBlock>{snippet}</CodeBlock>
          <p>Import art-ui/react.css once and mount examples inside ArtProvider.</p>
          <Button onClick={() => inspect(JSON.stringify(agent.snapshot(), null, 2))}>
            Inspect page actions
          </Button>
          {actions && <CodeBlock>{actions}</CodeBlock>}
          {api && (
            <>
              <h2>Props, events and accessibility</h2>
              <div className="api">
                {api
                  .split("\n")
                  .filter(Boolean)
                  .map((line, i) =>
                    line.startsWith("### ") ? (
                      <h3 key={i}>{line.slice(4)}</h3>
                    ) : (
                      <p key={i}>
                        {line
                          .replace(/^- /, "")
                          .split("`")
                          .map((part, j) => (j % 2 ? <code key={j}>{part}</code> : part))}
                      </p>
                    ),
                  )}
              </div>
            </>
          )}
        </main>
      </div>
    </ArtProvider>
  );
}
createRoot(document.getElementById("root")!).render(<Gallery />);
