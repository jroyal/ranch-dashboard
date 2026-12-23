import { useState, type ReactNode } from "react"
import { ChevronDown, TriangleAlertIcon } from "lucide-react"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { DashboardData } from "@/types"
import { formatKwh, sum } from "./format"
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

type HistoryTab = "history" | "quality" | "unusual"
export interface HistoryOptions {
  tab?: HistoryTab
  onTab?: (value: HistoryTab | undefined) => void
}
export function Dashboard({
  tab,
  onTab,
  data,
  refreshFailed,
}: {
  data: DashboardData
  refreshFailed: boolean
} & HistoryOptions) {
  const offline = data.snapshot.online === false
  const previous = offline || data.snapshot.stale || refreshFailed || !data.snapshot.sample_time_utc
  return (
    <>
      {(offline || data.snapshot.stale) && (
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>
            {offline ? "The solar inverter is offline" : "Readings are out of date"}
          </AlertTitle>
        </Alert>
      )}
      <PowerSummary data={data} previous={previous} />
      <ChartPanel title="Solar power and ranch use">
        <TodayChart points={data.today.points} timezone={data.today.timezone} />
      </ChartPanel>
      <EnergyDetails title="Battery and grid">
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartPanel title="Power at the last reading">
            <CurrentPowerChart snapshot={data.snapshot} />
          </ChartPanel>
          <ChartPanel title="Battery and power today">
            <TodayChart points={data.today.points} timezone={data.today.timezone} detailed />
          </ChartPanel>
        </div>
      </EnergyDetails>
      <section>
        <button
          type="button"
          className="flex min-h-11 w-full cursor-pointer items-center justify-between font-semibold"
          aria-expanded={!!tab}
          onClick={() => onTab?.(tab ? undefined : "history")}
        >
          Energy history
          <ChevronDown aria-hidden className={tab ? "size-5 rotate-180" : "size-5"} />
        </button>
        {tab && <History data={data} tab={tab} onTab={onTab} />}
      </section>
    </>
  )
}

function History({ data, tab, onTab }: { data: DashboardData } & HistoryOptions) {
  const totals = data.daily.days.flatMap((day) => (day.solar_kwh == null ? [] : [day.solar_kwh]))
  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        if (value === "quality" || value === "history" || value === "unusual") onTab?.(value)
      }}
      className="gap-4"
    >
      <TabsList aria-label="Energy history" className="max-w-full group-data-horizontal/tabs:h-11">
        <TabsTrigger value="history">History</TabsTrigger>
        <TabsTrigger value="quality">Data quality</TabsTrigger>
        <TabsTrigger value="unusual">Unusual days</TabsTrigger>
      </TabsList>
      {!data.daily.energy_counter_scale_validated && (
        <p className="text-sm text-amber-800 dark:text-amber-300">
          Historical energy totals are estimates.
        </p>
      )}
      <TabsContent value="history" className="space-y-4">
        {totals.length > 0 && (
          <p className="text-base">
            <strong className="tabular-nums">{formatKwh(sum(totals))}</strong> of solar energy over{" "}
            {totals.length} recorded {totals.length === 1 ? "day" : "days"}
          </p>
        )}
        <div className="grid gap-4 xl:grid-cols-2">
          <ChartPanel title="Daily energy">
            <DailyEnergyChart days={data.daily.days} />
          </ChartPanel>
          <ChartPanel title="Battery highs and lows">
            <BatteryHistoryChart days={data.battery.days} />
          </ChartPanel>
          <ChartPanel title="Monthly energy">
            <MonthlyEnergyChart data={data} />
          </ChartPanel>
          <ChartPanel title="Year to date">
            <YtdChart data={data} />
          </ChartPanel>
        </div>
      </TabsContent>
      <TabsContent value="quality" className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <ChartPanel title="Daily coverage">
          <QualityChart data={data} />
        </ChartPanel>
        <QualitySummary data={data} />
      </TabsContent>
      <TabsContent value="unusual">
        <UnusualDaysTable data={data} />
      </TabsContent>
    </Tabs>
  )
}

function EnergyDetails({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <details className="group min-w-0" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden className="size-5 group-open:rotate-180" />
      </summary>
      {open && <div className="mt-2 min-w-0 space-y-4">{children}</div>}
    </details>
  )
}
