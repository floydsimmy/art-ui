"use client";
import type { ComponentProps } from "react";

export function Sidebar(props: ComponentProps<"aside">) {
  return <aside data-art="sidebar" {...props} />;
}
export function Breadcrumb(props: ComponentProps<"nav">) {
  return <nav aria-label="Breadcrumb" data-art="breadcrumb" {...props} />;
}
export function Card(props: ComponentProps<"section">) {
  return <section data-art="card" {...props} />;
}
export function Item(props: ComponentProps<"div">) {
  return <div data-art="item" {...props} />;
}
export function Kbd(props: ComponentProps<"kbd">) {
  return <kbd data-art="kbd" {...props} />;
}
export function AspectRatio({ ratio = 1, style, ...props }: ComponentProps<"div"> & { ratio?: number }) {
  return <div data-art="ratio" style={{ aspectRatio: ratio, ...style }} {...props} />;
}
export function Direction(props: ComponentProps<"div"> & { dir: "rtl" | "ltr" | "auto" }) {
  return <div {...props} />;
}
export function Table(props: ComponentProps<"table">) {
  return (
    <div data-art="overflow">
      <table data-art="table" {...props} />
    </div>
  );
}
export type ChartProps = Omit<ComponentProps<"figure">, "children"> & {
  label: string;
  data: readonly { label: string; value: number }[];
};
export function Chart({ label, data, ...props }: ChartProps) {
  if (data.some((row) => !Number.isFinite(row.value) || row.value < 0))
    throw new RangeError("Bar values must be finite and nonnegative");
  const max = data.reduce((peak, row) => Math.max(peak, row.value), 0);
  return (
    <figure data-art="chart" {...props}>
      <figcaption>{label}</figcaption>
      {!data.length && <span>No data</span>}
      {data.map((row) => (
        <div key={row.label}>
          <span>{row.label}</span>
          <div aria-hidden="true">
            <div style={{ width: (max ? (row.value / max) * 100 : 0) + "%" }} />
          </div>
          <span>{row.value}</span>
        </div>
      ))}
    </figure>
  );
}
