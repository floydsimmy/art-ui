"use client";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Badge, Alert } from "./feedback.js";
import { Button } from "./button.js";
import { RadioGroup, Radio, RadioIndicator } from "./radio.js";
import { Label } from "./label.js";
import { ScrollArea, ScrollAreaViewport, ScrollAreaContent, ScrollAreaScrollToEnd } from "./scroll-area.js";

export type RunStatus = "queued" | "running" | "awaiting approval" | "completed" | "failed" | "cancelled";
export type MessageProps = ComponentProps<"article"> & { author: string; streaming?: boolean };
export function Message({ author, streaming, children, ...props }: MessageProps) {
  return (
    <article data-art="message" aria-label={author} aria-busy={streaming} {...props}>
      <header>
        {author}
        {streaming && <Badge>Streaming</Badge>}
      </header>
      {children}
    </article>
  );
}
export function MessageScroller({ children, ...props }: ComponentProps<"div">) {
  return (
    <div data-art="messages" {...props}>
      <ScrollArea stickToEnd>
        <ScrollAreaViewport role="log" aria-label="Conversation">
          <ScrollAreaContent>{children}</ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollToEnd>Latest</ScrollAreaScrollToEnd>
      </ScrollArea>
    </div>
  );
}
export function Bubble(props: ComponentProps<"div">) {
  return <div data-art="bubble" {...props} />;
}
export function Attachment({
  name,
  href,
  ...props
}: Omit<ComponentProps<"a">, "children"> & { name: string; href: string }) {
  return (
    <a data-art="attachment" download={name} href={href} {...props}>
      {name}
    </a>
  );
}
export function CodeBlock({
  children,
  language,
  ...props
}: ComponentProps<"pre"> & { children: string; language?: string }) {
  return (
    <pre data-art="code" {...props}>
      <code data-language={language}>{children}</code>
    </pre>
  );
}
export type TraceProps = Omit<ComponentProps<"details">, "title"> & {
  title: ReactNode;
  status: RunStatus;
  onRetry?: () => void | Promise<void>;
  onDecision?: (approved: boolean) => void | Promise<void>;
};
export function Trace({ title, status, onRetry, onDecision, children, ...props }: TraceProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function perform(action: () => void | Promise<void>) {
    setPending(true);
    setError(false);
    try {
      await action();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <details data-art="trace" {...props}>
      <summary>
        {title} <Badge role="status">{status}</Badge>
      </summary>
      {children}
      {status === "failed" && onRetry && (
        <Button disabled={pending} onClick={() => perform(onRetry)}>
          Retry
        </Button>
      )}
      {status === "awaiting approval" && onDecision && (
        <>
          <Button disabled={pending} onClick={() => perform(() => onDecision(true))}>
            Approve
          </Button>
          <Button disabled={pending} onClick={() => perform(() => onDecision(false))}>
            Decline
          </Button>
        </>
      )}
      {error && <Alert>Action failed. Try again.</Alert>}
    </details>
  );
}

export type QuestionnaireProps = Omit<ComponentProps<"form">, "onSubmit" | "children" | "defaultValue"> & {
  question: string;
  options: readonly string[];
  onAnswer: (answer: string) => void | Promise<void>;
  value?: string;
  defaultValue?: string;
  onValueChange?: (answer: string) => void;
};
export function Questionnaire({
  question,
  options,
  onAnswer,
  value,
  defaultValue,
  onValueChange,
  ...props
}: QuestionnaireProps) {
  const [selection, setSelection] = useState(defaultValue ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const answer = value ?? selection;
  return (
    <form
      data-art="form"
      {...props}
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending || !options.includes(answer)) return;
        setPending(true);
        setError(false);
        try {
          await onAnswer(answer);
        } catch {
          setError(true);
        } finally {
          setPending(false);
        }
      }}
    >
      <RadioGroup
        aria-label={question}
        value={answer}
        disabled={pending}
        onValueChange={(next) => {
          if (next != null) {
            setSelection(next);
            onValueChange?.(next);
          }
        }}
      >
        {question}
        {options.map((option) => (
          <Label key={option}>
            <Radio value={option}>
              <RadioIndicator />
            </Radio>
            {option}
          </Label>
        ))}
      </RadioGroup>
      <Button type="submit" disabled={pending || !options.includes(answer)}>
        {pending ? "Sending…" : "Submit"}
      </Button>
      {error && <Alert>Could not send your answer. Try again.</Alert>}
    </form>
  );
}
