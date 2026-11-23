export function MovieSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card" aria-hidden="true">
      <div className="skeleton aspect-[2/3]" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-5 w-4/5 rounded-md" />
        <div className="skeleton h-4 w-3/5 rounded-md" />
        <div className="skeleton h-16 w-full rounded-md" />
      </div>
    </div>
  )
}
