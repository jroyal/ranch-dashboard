import type { ReactNode } from "react"
export { activePoint, isolatedPoint } from "@/components/chart-points"
import { Skeleton } from "@/components/ui/skeleton"

export function DashboardSkeleton() {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading energy readings</span>
      <Skeleton className="h-8 w-32" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="station-card min-h-32 space-y-3 first:col-span-2 sm:first:col-span-1"
          >
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-8 w-3/4" />
          </div>
        ))}
      </div>
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-80 w-full" />
    </div>
  )
}

export function ChartPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="station-card @container min-w-0 space-y-3">
      <h3 className="section-title">{title}</h3>
      {children}
    </section>
  )
}

export function ChartEmpty({ title }: { title: string }) {
  return <p className="py-6 text-sm text-muted-foreground">{title}</p>
}
