"use client";

import { forwardRef, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?:  string;
  options?: { value: string; label: string; disabled?: boolean }[];
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, hint, options, id, children, ...props }, ref) => {
    const selectId = id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label
            htmlFor={selectId}
            className="text-[12px] font-medium"
            style={{ color: "var(--ink-2)" }}
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={[
              "input appearance-none pr-9 cursor-pointer",
              error ? "border-[var(--absent)] focus:shadow-[0_0_0_3px_var(--absent-soft)]" : "",
              className ?? "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-invalid={!!error}
            {...props}
          >
            {options
              ? options.map((o) => (
                  <option key={o.value} value={o.value} disabled={o.disabled}>
                    {o.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            size={15}
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--ink-3)" }}
          />
        </div>
        {error && (
          <p className="text-[12px]" style={{ color: "var(--absent)" }}>
            {error}
          </p>
        )}
        {!error && hint && (
          <p className="text-[12px]" style={{ color: "var(--ink-3)" }}>
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = "Select";

export { Select };
