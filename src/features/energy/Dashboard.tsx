import { useMemo } from "react"
import {
  BatteryIcon,
  ChartColumnIcon,
  ChartLineIcon,
  DatabaseIcon,
  SunIcon,
  TableIcon,
  TriangleAlertIcon,
  ZapIcon,
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { DashboardData } from "@/types"
import {
  ageLabel,
  formatNumber,
  formatWatts,
  formatPercent,
  formatKwh,
  formatDateTime,
  gridState,
} from "./format"
import { buildSummary } from "./summary"
import { MetricCard, ChartPanel } from "./panels"
import { CurrentPowerChart, TodayChart } from "./current-charts"
import {
  DailyEnergyChart,
  BatteryHistoryChart,
  MonthlyEnergyChart,
  YtdChart,
  QualityChart,
} from "./history-charts"
import { QualitySummary, UnusualDaysTable } from "./quality"

export function Dashboard({ data, loading }: { data: DashboardData; loading: boolean }) {
  const summary = useMemo(() => buildSummary(data), [data])

  return (
    <>
      {data.snapshot.stale ? (
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>Latest current-state sample is stale</AlertTitle>
          <AlertDescription>
            The newest sample is {ageLabel(data.snapshot.age_seconds)}. Charts still show the latest
            stored history.
          </AlertDescription>
        </Alert>
      ) : null}

      {!data.daily.energy_counter_scale_validated ? (
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>Daily kWh counters are not fully validated</AlertTitle>
          <AlertDescription>
            Daily energy uses scale {formatNumber(data.daily.energy_counter_scale, 1)} from the API
            layer. Load candidates: {data.daily.load_counter_candidates.join(", ")}.
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Solar now"
          value={formatWatts(data.snapshot.solar_input_w)}
          detail={
            data.snapshot.sample_time_utc
              ? `Sampled ${formatDateTime(data.snapshot.sample_time_utc)}`
              : "No timestamp"
          }
          badge={data.snapshot.solar_input_w > 0 ? "Producing" : "Idle"}
          badgeVariant={data.snapshot.solar_input_w > 0 ? "secondary" : "outline"}
          icon={SunIcon}
        />
        <MetricCard
          label="Ranch load"
          value={formatWatts(data.snapshot.load_w)}
          detail="Current inverter-reported load"
          badge={summary.loadPressure}
          badgeVariant="outline"
          icon={ZapIcon}
        />
        <MetricCard
          label="Battery"
          value={formatPercent(data.snapshot.battery_soc_pct)}
          detail={`${formatWatts(Math.abs(data.snapshot.battery_net_w))} ${data.snapshot.battery_net_w >= 0 ? "charging" : "discharging"}`}
          badge={
            data.snapshot.battery_soc_pct !== null && data.snapshot.battery_soc_pct < 85
              ? "Watch"
              : "Good"
          }
          badgeVariant={
            data.snapshot.battery_soc_pct !== null && data.snapshot.battery_soc_pct < 85
              ? "destructive"
              : "secondary"
          }
          icon={BatteryIcon}
        />
        <MetricCard
          label="Historical solar"
          value={formatKwh(summary.totalSolarKwh)}
          detail={`${summary.dayCount} days in local storage`}
          badge={summary.solarLoadRatio}
          badgeVariant="outline"
          icon={ChartColumnIcon}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <ChartPanel
          title="Current Power State"
          description={`${data.snapshot.source} source. Grid is ${gridState(data.snapshot.grid_w)}.`}
          action={loading ? <Badge variant="outline">Refreshing</Badge> : null}
        >
          <CurrentPowerChart snapshot={data.snapshot} />
        </ChartPanel>
        <ChartPanel title="Today" description={`${data.today.date} in ${data.today.timezone}`}>
          <TodayChart points={data.today.points} timezone={data.today.timezone} />
        </ChartPanel>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <ChartPanel
          title="Recent Daily Energy"
          description="Last 60 stored local days with solar and load kWh."
        >
          <DailyEnergyChart days={data.daily.days} />
        </ChartPanel>
        <ChartPanel
          title="Battery SOC Range"
          description="Daily high and low state of charge across the most recent 90 days."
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
          <ChartPanel title="Monthly Energy" description="Solar and load totals by local month.">
            <MonthlyEnergyChart data={data} />
          </ChartPanel>
          <ChartPanel title="Year To Date" description="Cumulative solar production and load.">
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
    </>
  )
}
