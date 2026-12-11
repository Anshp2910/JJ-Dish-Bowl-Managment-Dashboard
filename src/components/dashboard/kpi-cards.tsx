"use client";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type KpiVariant = "default" | "destructive" | "success" | "outline" | "secondary";

interface KPICardProps {
  title: string;
  value: string | number;
  sublabel: string;
  trend?: { value: number; label: string };
  variant?: KpiVariant;
  icon?: React.ReactNode;
  /** Draws the 2px zari thread. Reserve for the two headline metrics. */
  emphasis?: boolean;
  loading?: boolean;
}

const ICON_TONE: Record<KpiVariant, string> = {
  default: "bg-brand-soft text-brand",
  destructive: "bg-danger-soft text-danger",
  success: "bg-success-soft text-success",
  outline: "bg-info-soft text-info",
  secondary: "bg-subtle text-body",
};

const TREND_TONE: Record<KpiVariant, string> = {
  default: "bg-subtle text-body",
  destructive: "bg-danger-soft text-danger-text",
  success: "bg-success-soft text-success-text",
  outline: "bg-info-soft text-info-text",
  secondary: "bg-subtle text-body",
};

export function KPICard({
  title,
  value,
  sublabel,
  trend,
  variant = "default",
  icon,
  emphasis = false,
  loading = false,
}: KPICardProps) {
  if (loading) {
    return (
      <Card
        className={cn("relative overflow-hidden p-5", emphasis && "zari-top")}
        aria-busy="true"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton circle className="h-10 w-10" />
        </div>
        <span className="sr-only">Loading {title}</span>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "relative overflow-hidden p-5 transition-shadow hover:shadow-card-hover",
        emphasis && "zari-top",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
            {title}
          </p>
          <p className="mt-3 truncate text-[28px] font-bold leading-none tracking-tight text-ink tabular-nums">
            {value}
          </p>
          <p className="mt-2 truncate text-xs text-muted">{sublabel}</p>
        </div>
        {icon && (
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg [&>svg]:h-[18px] [&>svg]:w-[18px]",
              ICON_TONE[variant],
            )}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>

      {trend && (
        <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
          <span
            className={cn(
              "inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold tabular-nums",
              TREND_TONE[variant],
            )}
          >
            {trend.value >= 0 ? "+" : ""}
            {trend.value}
          </span>
          <span className="text-xs text-muted">{trend.label}</span>
        </div>
      )}
    </Card>
  );
}

export function KPIRow({ cards }: { cards: KPICardProps[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <KPICard key={card.title} {...card} />
      ))}
    </div>
  );
}
