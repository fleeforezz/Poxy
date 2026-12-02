import { cn } from '@/lib/format';

export function SkeletonBox({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800', className)} />;
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border bg-app/50 px-4 py-3">
        <SkeletonBox className="h-3.5 w-32" />
        <SkeletonBox className="h-3.5 w-24" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-4 py-4">
            <div className="flex items-center gap-3">
              <SkeletonBox className="h-9 w-9 rounded-lg" />
              <div className="space-y-1.5">
                <SkeletonBox className="h-3.5 w-32" />
                <SkeletonBox className="h-3 w-20" />
              </div>
            </div>
            <SkeletonBox className="h-3.5 w-28" />
            <SkeletonBox className="h-5 w-20 rounded-full" />
            <SkeletonBox className="h-8 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-4 rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <SkeletonBox className="h-4 w-28" />
            <SkeletonBox className="h-5 w-14 rounded-full" />
          </div>
          <SkeletonBox className="h-8 w-32" />
          <div className="space-y-2 border-t border-border pt-3">
            <SkeletonBox className="h-3 w-full" />
            <SkeletonBox className="h-3 w-3/4" />
          </div>
          <SkeletonBox className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  const bars = [40, 65, 50, 80, 55, 90, 70, 60, 85, 75];
  return (
    <div className="rounded-xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between">
        <SkeletonBox className="h-4 w-48" />
        <SkeletonBox className="h-7 w-32" />
      </div>
      <div className="mt-6 flex h-44 items-end gap-3">
        {bars.map((pct, i) => (
          <div
            key={i}
            style={{ height: `${pct}%` }}
            className="flex-1 animate-pulse rounded-t-md bg-slate-200/70 dark:bg-slate-800"
          />
        ))}
      </div>
    </div>
  );
}
