// Reusable skeleton building blocks

export function Skeleton({ className = "" }) {
  return (
    <div className={`animate-pulse bg-slate-700/60 rounded-lg ${className}`} />
  );
}

// Mimics a StatCard
export function StatCardSkeleton() {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 flex items-center gap-4">
      <Skeleton className="w-12 h-12 rounded-xl shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3 w-20 rounded" />
        <Skeleton className="h-7 w-12 rounded" />
      </div>
    </div>
  );
}

// Mimics a ServiceCard
export function ServiceCardSkeleton() {
  return (
    <div className="h-full bg-slate-800 border border-slate-700 rounded-2xl p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="h-3 w-48 rounded" />
        </div>
        <Skeleton className="h-6 w-14 rounded-full shrink-0" />
      </div>
      {/* Metrics */}
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-slate-700/40 rounded-xl p-2.5 space-y-1.5">
            <Skeleton className="h-2.5 w-10 rounded" />
            <Skeleton className="h-4 w-14 rounded" />
          </div>
        ))}
      </div>
      {/* Footer */}
      <div className="mt-auto flex justify-between">
        <Skeleton className="h-3 w-16 rounded" />
        <Skeleton className="h-3 w-24 rounded" />
      </div>
    </div>
  );
}

// Mimics the Services summary bar
export function SummaryBarSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 flex items-center gap-3"
        >
          <Skeleton className="w-8 h-8 rounded-xl shrink-0" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-2.5 w-12 rounded" />
            <Skeleton className="h-4 w-8 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
