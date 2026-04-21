"use client";

import { forwardRef, type InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?:   string;
  error?:   string;
  hint?:    string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, leading, trailing, id, ...props }, ref) => {
    const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    const inputEl = (
      <input
        ref={ref}
        id={inputId}
        className={[
          "input",
          leading  ? "pl-9"  : "",
          trailing ? "pr-9"  : "",
          error    ? "border-[var(--absent)] focus:shadow-[0_0_0_3px_var(--absent-soft)]" : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-invalid={!!error}
        aria-describedby={
          error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
        }
        {...props}
      />
    );

    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[12px] font-medium"
            style={{ color: "var(--ink-2)" }}
          >
            {label}
          </label>
        )}
        {leading || trailing ? (
          <div className="relative">
            {leading && (
              <span
                className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--ink-3)" }}
              >
                {leading}
              </span>
            )}
            {inputEl}
            {trailing && (
              <span
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--ink-3)" }}
              >
                {trailing}
              </span>
            )}
          </div>
        ) : (
          inputEl
        )}
        {error && (
          <p
            id={`${inputId}-error`}
            className="text-[12px]"
            style={{ color: "var(--absent)" }}
          >
            {error}
          </p>
        )}
        {!error && hint && (
          <p
            id={`${inputId}-hint`}
            className="text-[12px]"
            style={{ color: "var(--ink-3)" }}
          >
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

export { Input };
