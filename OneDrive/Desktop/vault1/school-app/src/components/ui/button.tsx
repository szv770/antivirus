"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva("btn", {
  variants: {
    variant: {
      primary:   "btn-primary",
      secondary: "btn-secondary",
      ghost:     "btn-ghost",
      danger:    "btn-danger",
    },
    size: {
      sm:   "btn-sm",
      md:   "",
      lg:   "btn-lg",
      icon: "btn-icon",
    },
  },
  defaultVariants: {
    variant: "primary",
    size:    "md",
  },
});

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={buttonVariants({ variant, size, className })}
        disabled={disabled ?? loading}
        aria-busy={loading}
        {...props}
      >
        {loading ? (
          <>
            <span
              className="animate-spin inline-block w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full"
              aria-hidden
            />
            {children}
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

export { Button, buttonVariants };
