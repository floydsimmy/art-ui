"use client";
import { Button as Primitive, type ButtonProps as Props } from "@ui-sdk/react/button";
import type { ComponentProps } from "react";
export type ButtonProps = Props & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
};
export function Button({ variant = "secondary", size = "md", ...props }: ButtonProps) {
  return (
    <Primitive
      data-variant={variant === "primary" ? "solid" : variant === "danger" ? "destructive" : variant}
      data-art-size={size}
      {...props}
    />
  );
}
export function ButtonGroup(props: ComponentProps<"div">) {
  return <div role="group" data-art="buttons" {...props} />;
}
