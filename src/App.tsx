import { RefreshCcwIcon, TriangleAlertIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dashboard } from "@/features/energy/Dashboard"
import { DashboardSkeleton, FreshnessBadge } from "@/features/energy/panels"
import { useEnergyDashboard } from "@/features/energy/useEnergyDashboard"
import { formatDateTime } from "@/features/energy/format"

export default function App() {
  const { data, error, isPending, isFetching, dataUpdatedAt, refetch } = useEnergyDashboard()

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-medium tracking-tight">Energy</h1>
            {data && <FreshnessBadge snapshot={data.snapshot} refreshFailed={!!error} />}
          </div>
          <p className="text-sm text-muted-foreground">
            EG4 inverter state, battery posture, daily production, load, and collection quality.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2" aria-live="polite">
          {dataUpdatedAt > 0 && (
            <Badge variant="outline">
              Loaded {formatDateTime(new Date(dataUpdatedAt).toISOString())}
            </Badge>
          )}
          <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCcwIcon
              data-icon="inline-start"
              className={isFetching ? "motion-safe:animate-spin" : ""}
            />
            {isFetching ? "Refreshing" : "Refresh"}
          </Button>
        </div>
      </header>
      {error && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>{data ? "Refresh failed" : "Dashboard data unavailable"}</AlertTitle>
          <AlertDescription>
            {error.message}
            {data && " Showing the last successful refresh."}
          </AlertDescription>
        </Alert>
      )}
      {isPending && <DashboardSkeleton />}
      {data && <Dashboard data={data} loading={isFetching} />}
    </div>
  )
}
