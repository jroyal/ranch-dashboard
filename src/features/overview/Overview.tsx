import { Battery, House, Sun } from "lucide-react"
import { Metric, OverviewSection, PageHeader, Updated } from "@/components/dashboard"
import { Button } from "@/components/ui/button"
import { useEnergyDashboard } from "@/features/energy/useEnergyDashboard"
import { WeatherOverview } from "@/features/weather/WeatherOverview"
import { formatNumber, formatPercent } from "@/features/energy/format"

function power(value?: number | null) {
  return value == null ? "—" : `${formatNumber(value, 0)} W`
}

export function Overview() {
  const query = useEnergyDashboard()
  const sample = query.data?.snapshot
  return (
    <div className="space-y-6">
      <PageHeader title="Overview" />
      <OverviewSection
        title="Energy"
        to="/energy"
        status={
          sample && (
            <>
              {(sample.stale || sample.online === false) && (
                <span className="text-xs text-destructive">
                  {sample.online === false ? "Offline" : "Stale data"}
                </span>
              )}
              <Updated value={sample.sample_time_utc} timezone={query.data!.today.timezone} />
            </>
          )
        }
      >
        {query.isError && (
          <div role="alert" className="flex items-center justify-between gap-2 text-sm">
            {sample ? "Energy refresh failed." : "Energy readings unavailable."}
            <Button onClick={() => void query.refetch()} variant="outline">
              Retry
            </Button>
          </div>
        )}
        {(sample || query.isPending) && (
          <div
            aria-busy={query.isPending}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 max-sm:[&>*:first-child]:col-span-2"
          >
            <Metric
              label="Solar power"
              icon={Sun}
              color="text-amber-600 dark:text-amber-300"
              pending={query.isPending}
              value={power(sample?.solar_input_w)}
            />
            <Metric
              label="Ranch use"
              icon={House}
              color="text-sky-600 dark:text-sky-300"
              pending={query.isPending}
              value={power(sample?.load_w)}
            />
            <Metric
              label="Battery"
              icon={Battery}
              color="text-emerald-600 dark:text-emerald-300"
              pending={query.isPending}
              value={sample?.battery_soc_pct == null ? "—" : formatPercent(sample.battery_soc_pct)}
            />
          </div>
        )}
      </OverviewSection>
      <WeatherOverview />
    </div>
  )
}
