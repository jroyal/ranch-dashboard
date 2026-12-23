import { getRouteApi } from "@tanstack/react-router"
import { TriangleAlertIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { Dashboard, type HistoryOptions } from "@/features/energy/Dashboard"
import { DashboardSkeleton } from "@/features/energy/panels"
import { useEnergyDashboard } from "@/features/energy/useEnergyDashboard"
import { PageHeader, Refresh } from "@/components/dashboard"

const route = getRouteApi("/energy")
export default function EnergyPage() {
  const { tab } = route.useSearch()
  const navigate = route.useNavigate()
  return (
    <App tab={tab} onTab={(next) => void navigate({ search: { tab: next }, resetScroll: false })} />
  )
}
export function App(props: HistoryOptions) {
  const { data, error, isPending, isFetching, refetch } = useEnergyDashboard()

  return (
    <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
      <PageHeader title="Energy">
        <Refresh label="Refresh energy" busy={isFetching} action={() => void refetch()} />
      </PageHeader>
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
      {data && <Dashboard {...props} data={data} refreshFailed={!!error} />}
    </div>
  )
}
