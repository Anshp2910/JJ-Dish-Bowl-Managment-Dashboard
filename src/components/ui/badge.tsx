"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/* 6px status dot rendered before the label. */
const DOT =
  "before:h-1.5 before:w-1.5 before:shrink-0 before:rounded-full before:content-['']";

const badgeVariants = {
  default: "border-transparent bg-brand text-brand-foreground",
  secondary: "border-border bg-subtle text-body",
  destructive: "border-danger-border bg-danger-soft text-danger-text",
  outline: "border-border bg-transparent text-muted",
  success: `border-success-border bg-success-soft text-success-text before:bg-success ${DOT}`,
  warning: `border-warning-border bg-warning-soft text-warning-text before:bg-warning ${DOT}`,
  danger: `border-danger-border bg-danger-soft text-danger-text before:bg-danger ${DOT}`,
  info: `border-info-border bg-info-soft text-info-text before:bg-info ${DOT}`,
  neutral: `border-neutral-border bg-neutral-soft text-neutral-text before:bg-caption ${DOT}`,
} as const;

type BadgeVariant = keyof typeof badgeVariants;

const Badge = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<"div"> & {
    variant?: BadgeVariant;
  }
>(({ className, variant = "default", ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "inline-flex h-6 w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[11px] font-semibold leading-none tracking-wide",
        badgeVariants[variant],
        className,
      )}
      {...props}
    />
  );
});
Badge.displayName = "Badge";

export { Badge, type BadgeVariant };
