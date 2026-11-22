export default function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded bg-muted" />

        <div className="h-4 w-80 rounded bg-muted" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({
          length: 6,
        }).map((_, index) => (
          <div key={index} className="h-32 rounded-xl border bg-card" />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="h-[380px] rounded-xl border bg-card" />

        <div className="h-[380px] rounded-xl border bg-card" />
      </div>

      <div className="h-80 rounded-xl border bg-card" />
    </div>
  );
}
