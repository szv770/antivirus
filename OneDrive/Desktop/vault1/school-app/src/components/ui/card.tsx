import { forwardRef, type HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";

const cardVariants = cva("card", {
  variants: {
    hover: {
      true:  "card-hover cursor-pointer",
      false: "",
    },
    padding: {
      none: "!p-0",
      sm:   "!p-3",
      md:   "",       // default (16px from .card)
      lg:   "!p-6",
    },
  },
  defaultVariants: {
    hover:   false,
    padding: "md",
  },
});

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, hover, padding, ...props }, ref) => (
    <div ref={ref} className={cardVariants({ hover, padding, className })} {...props} />
  )
);
Card.displayName = "Card";

const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={["flex items-center justify-between gap-3 mb-3", className].filter(Boolean).join(" ")}
      {...props}
    />
  )
);
CardHeader.displayName = "CardHeader";

const CardTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={["text-[15px] font-semibold", className].filter(Boolean).join(" ")}
      style={{ color: "var(--ink)" }}
      {...props}
    />
  )
);
CardTitle.displayName = "CardTitle";

const CardBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={className} {...props} />
  )
);
CardBody.displayName = "CardBody";

const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={[
        "flex items-center gap-2 mt-4 pt-3 border-t",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ borderColor: "var(--line)" }}
      {...props}
    />
  )
);
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardTitle, CardBody, CardFooter, cardVariants };
