import { useState, type ReactNode } from "react"
import { ChartLineIcon, DatabaseIcon, TableIcon, TriangleAlertIcon } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { DashboardData } from "@/types"
import { formatNumber, formatKwh } from "./format"
import { PowerSummary } from "./PowerSummary"
import { ChartPanel } from "./panels"
import { CurrentPowerChart, TodayChart } from "./current-charts"
import {
  DailyEnergyChart,
  BatteryHistoryChart,
  MonthlyEnergyChart,
  YtdChart,
  QualityChart,
} from "./history-charts"
import { QualitySummary, UnusualDaysTable } from "./quality"

export function Dashboard({
  data,
  refreshFailed,
}: {
  data: DashboardData
  refreshFailed: boolean
}) {
  const offline = data.snapshot.online === false
  const previous = offline || data.snapshot.stale || refreshFailed || !data.snapshot.sample_time_utc
  const totals = data.daily.days.flatMap((day) => (day.solar_kwh == null ? [] : [day.solar_kwh]))
  return (
    <>
      {(offline || data.snapshot.stale) && (
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>
            {offline ? "The solar inverter is offline" : "Readings are out of date"}
          </AlertTitle>
          <AlertDescription>
            The numbers below may have changed since the last reading.
          </AlertDescription>
        </Alert>
      )}
      <PowerSummary data={data} previous={previous} />
      <ChartPanel
        title="Solar power and ranch use"
        description="Compare the two lines to see when the panels produced more power than the ranch used. Times are local to the ranch."
      >
        <TodayChart points={data.today.points} timezone={data.today.timezone} />
      </ChartPanel>
      <EnergyDetails title="Battery, grid and technical details">
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <ChartPanel
            title="Power at the last reading"
            description="Power in kilowatts (kW). One kilowatt equals 1,000 watts."
          >
            <CurrentPowerChart snapshot={data.snapshot} />
          </ChartPanel>
          <ChartPanel
            title="Battery and power today"
            description="Battery level is on the right. Power is on the left."
          >
            <TodayChart points={data.today.points} timezone={data.today.timezone} detailed />
          </ChartPanel>
          <p className="text-sm text-muted-foreground">
            Source: {data.snapshot.source}. Daily counter scale:{" "}
            {formatNumber(data.daily.energy_counter_scale, 1)}. Usage counters:{" "}
            {data.daily.load_counter_candidates.join(", ") || "Unknown"}.
          </p>
        </div>
      </EnergyDetails>
      <EnergyDetails title="Energy history and data quality">
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-5">
          {!data.daily.energy_counter_scale_validated && (
            <p>
              Historical energy totals are estimates. We haven’t verified the daily readings yet.
            </p>
          )}
          {totals.length > 0 && (
            <p>
              Solar generated over {totals.length} recorded days:{" "}
              {formatKwh(totals.reduce((sum, n) => sum + n, 0))}
            </p>
          )}
          <section className="grid gap-5 xl:grid-cols-2">
            <ChartPanel
              title="Recent Daily Energy"
              description="Solar energy and ranch use over the last 60 recorded days."
            >
              <DailyEnergyChart days={data.daily.days} />
            </ChartPanel>
            <ChartPanel
              title="Battery highs and lows"
              description="Highest and lowest battery levels each day for up to 90 days."
            >
              <BatteryHistoryChart days={data.battery.days} />
            </ChartPanel>
          </section>

          <Tabs defaultValue="history" className="gap-4">
            <TabsList className="max-w-full group-data-horizontal/tabs:h-auto">
              <TabsTrigger value="history">
                <ChartLineIcon data-icon="inline-start" className="hidden min-[390px]:block" />
                History
              </TabsTrigger>
              <TabsTrigger value="quality">
                <DatabaseIcon data-icon="inline-start" className="hidden min-[390px]:block" />
                Data Quality
              </TabsTrigger>
              <TabsTrigger value="unusual">
                <TableIcon data-icon="inline-start" className="hidden min-[390px]:block" />
                Unusual Days
              </TabsTrigger>
            </TabsList>

            <TabsContent value="history" className="grid gap-5 xl:grid-cols-2">
              <ChartPanel
                title="Monthly Energy"
                description="Solar energy and ranch use each month."
              >
                <MonthlyEnergyChart data={data} />
              </ChartPanel>
              <ChartPanel
                title="Year To Date"
                description="Running totals for solar energy and ranch use."
              >
                <YtdChart data={data} />
              </ChartPanel>
            </TabsContent>

            <TabsContent value="quality" className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
              <ChartPanel
                title="Coverage"
                description="Daily sample coverage. The reference line marks 90%."
              >
                <QualityChart data={data} />
              </ChartPanel>
              <QualitySummary data={data} />
            </TabsContent>

            <TabsContent value="unusual">
              <UnusualDaysTable data={data} />
            </TabsContent>
          </Tabs>
        </div>
      </EnergyDetails>
    </>
  )
}

function EnergyDetails({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <details
      className="rounded-2xl border p-4"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">{title}</summary>
      {open && children}
    </details>
  )
}
