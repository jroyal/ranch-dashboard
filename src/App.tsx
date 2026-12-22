import { RefreshCcwIcon, TriangleAlertIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dashboard } from "@/features/energy/Dashboard"
import { DashboardSkeleton } from "@/features/energy/panels"
import { useEnergyDashboard } from "@/features/energy/useEnergyDashboard"
import { formatDateTime } from "@/features/energy/format"

export default function App() {
  const { data, error, isPending, isFetching, refetch } = useEnergyDashboard()

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="pl-14 md:pl-0 text-2xl font-semibold tracking-tight">Energy</h1>
          {data && (
            <p className="text-sm text-muted-foreground">
              {data.snapshot.sample_time_utc
                ? `Last reading · ${formatDateTime(data.snapshot.sample_time_utc)}`
                : "Reading time unknown"}
            </p>
          )}
        </div>
        <div aria-live="polite">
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
            {data ? "Showing the last readings we received." : "Try refreshing in a moment."}
            <details>
              <summary className="cursor-pointer">Technical details</summary>
              {error.message}
            </details>
          </AlertDescription>
        </Alert>
      )}
      {isPending && <DashboardSkeleton />}
      {data && <Dashboard data={data} refreshFailed={!!error} />}
    </div>
  )
}
