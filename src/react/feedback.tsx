"use client";
import type { ComponentProps } from "react";
export function Badge(props: ComponentProps<"span">) {
  return <span data-art="badge" {...props} />;
}
export function Marker(props: ComponentProps<"mark">) {
  return <mark data-art="marker" {...props} />;
}
export function Alert(props: ComponentProps<"div">) {
  return <div role="alert" data-art="alert" {...props} />;
}
export function Empty(props: ComponentProps<"div">) {
  return <div role="status" data-art="empty" {...props} />;
}
export function Skeleton(props: ComponentProps<"div">) {
  return <div aria-hidden="true" data-art="skeleton" {...props} />;
}
export function Spinner(props: ComponentProps<"span">) {
  return <span role="status" aria-label="Loading" data-art="spinner" {...props} />;
}
