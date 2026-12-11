import { cn } from "@/lib/utils";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Apply the shimmer to a circle (avatars, icon tiles). */
  circle?: boolean;
}

export function Skeleton({ className, circle, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse bg-subtle-strong",
        circle ? "rounded-full" : "rounded-md",
        className,
      )}
      {...props}
    />
  );
}

/** Placeholder rows for data tables — keeps column rhythm while loading. */
export function TableSkeleton({
  rows = 6,
  columns = 5,
  className,
}: {
  rows?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <div className={cn("w-full", className)} aria-busy="true" aria-live="polite">
      <div className="flex h-10 items-center gap-4 border-b border-border bg-subtle px-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton
            key={i}
            className={cn("h-3", i === 0 ? "w-20" : "w-16")}
          />
        ))}
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, row) => (
          <div key={row} className="flex h-[52px] items-center gap-4 px-4">
            {Array.from({ length: columns }).map((_, col) => (
              <Skeleton
                key={col}
                className={cn("h-3.5", col === 0 ? "w-24" : "w-20")}
              />
            ))}
          </div>
        ))}
      </div>
      <span className="sr-only">Loading data…</span>
    </div>
  );
}
