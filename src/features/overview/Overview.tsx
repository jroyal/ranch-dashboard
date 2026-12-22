import { Link } from "@tanstack/react-router"
import { ArrowRight, Battery, Sun, Zap } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useEnergyDashboard } from "@/features/energy/useEnergyDashboard"

import { WeatherOverview } from "@/features/weather/WeatherOverview"

const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })
function power(value: number | null) {
  return value === null ? "Unavailable" : `${numberFormat.format(value / 1000)} kW`
}

export function Overview() {
  const query = useEnergyDashboard()
  const sample = query.data?.snapshot
  const metrics = [
    {
      label: "Solar production",
      value: sample ? power(sample.solar_input_w) : "Unavailable",
      icon: Sun,
    },
    { label: "Current load", value: sample ? power(sample.load_w) : "Unavailable", icon: Zap },
    {
      label: "Battery charge",
      value:
        sample?.battery_soc_pct == null
          ? "Unavailable"
          : `${numberFormat.format(sample.battery_soc_pct)}%`,
      icon: Battery,
    },
  ]

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-2 text-sm text-muted-foreground">Monitor ranch systems from one place.</p>
      </header>
      <section aria-labelledby="energy-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="energy-heading" className="text-xl font-semibold tracking-tight">
              Energy
            </h2>
            {sample && (
              <Badge
                variant={sample.stale || sample.online === false ? "destructive" : "secondary"}
              >
                {sample.stale
                  ? "Stale data"
                  : sample.online === false
                    ? "Offline"
                    : sample.online === true
                      ? "Online"
                      : "Status unknown"}
              </Badge>
            )}
          </div>
          <Link to="/energy" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Energy dashboard <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        {query.isError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm"
          >
            <span>
              {sample
                ? "Could not refresh energy data. Showing the last available sample."
                : "Energy data could not be loaded."}
            </span>
            <Button variant="outline" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          {metrics.map(({ label, value, icon: Icon }) => (
            <Card key={label}>
              <CardHeader className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
                <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
              </CardHeader>
              <CardContent className="text-2xl font-semibold tracking-tight tabular-nums">
                {query.isPending ? <Skeleton className="h-8 w-24" /> : value}
              </CardContent>
            </Card>
          ))}
        </div>
        {sample?.sample_time_utc && (
          <p className="text-xs text-muted-foreground">
            Last sample:{" "}
            <time dateTime={sample.sample_time_utc}>
              {new Date(sample.sample_time_utc).toLocaleString()}
            </time>
          </p>
        )}
        {query.isPending && (
          <p role="status" className="text-sm text-muted-foreground">
            Loading energy data…
          </p>
        )}
      </section>
      <WeatherOverview />
    </div>
  )
}
