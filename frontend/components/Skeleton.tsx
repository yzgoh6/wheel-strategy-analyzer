"use client";

function Pulse({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse bg-surface-hover rounded ${className}`} />;
}

export default function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      {/* Top metric cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-surface-card border-0.5 border-border rounded-lg p-4 space-y-2">
            <Pulse className="h-3 w-16" />
            <Pulse className="h-6 w-24" />
          </div>
        ))}
      </div>

      {/* Controls placeholder */}
      <div className="flex items-center justify-between">
        <Pulse className="h-9 w-48" />
        <Pulse className="h-9 w-56" />
      </div>

      {/* Recommended card */}
      <div className="bg-surface-card border-0.5 border-border rounded-lg p-5 space-y-3">
        <div className="flex justify-between">
          <Pulse className="h-4 w-20" />
          <Pulse className="h-4 w-28" />
        </div>
        <Pulse className="h-8 w-32" />
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1">
              <Pulse className="h-3 w-12" />
              <Pulse className="h-5 w-16" />
            </div>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface-card border-0.5 border-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b-0.5 border-border">
          <Pulse className="h-4 w-full" />
        </div>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="px-4 py-3 border-b-0.5 border-border flex gap-4">
            <Pulse className="h-4 w-16" />
            <Pulse className="h-4 w-20" />
            <Pulse className="h-4 w-12" />
            <Pulse className="h-4 w-12" />
            <Pulse className="h-4 w-12" />
            <Pulse className="h-4 w-10" />
            <Pulse className="h-4 w-10" />
            <Pulse className="h-4 w-14" />
            <Pulse className="h-4 flex-1" />
          </div>
        ))}
      </div>
    </div>
  );
}
