"use client";
import { Field as Root, FieldLabel } from "@ui-sdk/react/field";
import type { ComponentProps, ReactNode } from "react";
export * from "@ui-sdk/react/field";
export type FieldProps = ComponentProps<typeof Root> & { label?: ReactNode };
export function Field({ label, children, ...props }: FieldProps) {
  return (
    <Root {...props}>
      {(state) => (
        <>
          {label != null && <FieldLabel>{label}</FieldLabel>}
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </Root>
  );
}
export function Form(props: ComponentProps<"form">) {
  return <form data-art="form" {...props} />;
}
export function NativeSelect(props: ComponentProps<"select">) {
  return <select data-art="select" {...props} />;
}
