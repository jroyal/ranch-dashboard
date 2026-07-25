import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import {
  BatteryChargingIcon,
  BatteryIcon,
  ChartColumnIcon,
  ChartLineIcon,
  DatabaseIcon,
  RefreshCcwIcon,
  SunIcon,
  TableIcon,
  TriangleAlertIcon,
  ZapIcon,
} from "lucide-react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

import { loadDashboardData } from "@/api"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { DailyRow, DashboardData, Snapshot, TodayPoint } from "@/types"

const dateLabelFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
})

const monthLabelFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  year: "2-digit",
})

const timeLabelFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
})

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
})

const currentPowerConfig = {
  value: {
    label: "Power",
    color: "var(--chart-solar)",
  },
} satisfies ChartConfig

const todayChartConfig = {
  solar_kw: {
    label: "Solar",
    color: "var(--chart-solar)",
  },
  load_kw: {
    label: "Load",
    color: "var(--chart-load)",
  },
  charge_kw: {
    label: "Charge",
    color: "var(--chart-battery)",
  },
  discharge_kw: {
    label: "Discharge",
    color: "var(--chart-discharge)",
  },
  soc: {
    label: "SOC",
    color: "var(--chart-soc)",
  },
} satisfies ChartConfig

const energyChartConfig = {
  solar_kwh: {
    label: "Solar",
    color: "var(--chart-solar)",
  },
  load_kwh: {
    label: "Load",
    color: "var(--chart-load)",
  },
} satisfies ChartConfig

const batteryChartConfig = {
  min_soc: {
    label: "Daily low",
    color: "var(--chart-discharge)",
  },
  max_soc: {
    label: "Daily high",
    color: "var(--chart-battery)",
  },
} satisfies ChartConfig

const ytdChartConfig = {
  solar_kwh: {
    label: "Solar YTD",
    color: "var(--chart-solar)",
  },
  load_kwh: {
    label: "Load YTD",
    color: "var(--chart-load)",
  },
} satisfies ChartConfig

const qualityChartConfig = {
  coverage_pct: {
    label: "Coverage",
    color: "var(--chart-quality)",
  },
} satisfies ChartConfig

function App() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadedAt, setLoadedAt] = useState<Date | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const nextData = await loadDashboardData()
      setData(nextData)
      setLoadedAt(new Date())
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Dashboard data could not be loaded.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between lg:px-6">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-medium tracking-tight">Ranch Energy Dashboard</h1>
              {data ? <FreshnessBadge snapshot={data.snapshot} /> : null}
            </div>
            <p className="text-sm text-muted-foreground">
              EG4 inverter state, battery posture, daily production, load, and collection quality.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {loadedAt ? (
              <Badge variant="outline">Loaded {dateTimeFormatter.format(loadedAt)}</Badge>
            ) : null}
            <Button variant="outline" size="sm" onClick={refresh} disabled={loading}>
              <RefreshCcwIcon data-icon="inline-start" />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 lg:px-6">
        {error ? (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertTitle>Dashboard data unavailable</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {loading && !data ? <DashboardSkeleton /> : null}
        {data ? <Dashboard data={data} loading={loading} /> : null}
      </main>
    </div>
  )
}

function Dashboard({ data, loading }: { data: DashboardData; loading: boolean }) {
  const summary = useMemo(() => buildSummary(data), [data])

  return (
    <>
      {data.snapshot.stale ? (
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>Latest current-state sample is stale</AlertTitle>
          <AlertDescription>
            The newest sample is {ageLabel(data.snapshot.age_seconds)}. Charts still show the latest stored history.
          </AlertDescription>
        </Alert>
      ) : null}

      {!data.daily.energy_counter_scale_validated ? (
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>Daily kWh counters are not fully validated</AlertTitle>
          <AlertDescription>
            Daily energy uses scale {formatNumber(data.daily.energy_counter_scale, 1)} from the API layer.
            Load candidates: {data.daily.load_counter_candidates.join(", ")}.
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Solar now"
          value={formatWatts(data.snapshot.solar_input_w)}
          detail={data.snapshot.sample_time_utc ? `Sampled ${formatDateTime(data.snapshot.sample_time_utc)}` : "No timestamp"}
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
          badge={data.snapshot.battery_soc_pct !== null && data.snapshot.battery_soc_pct < 85 ? "Watch" : "Good"}
          badgeVariant={data.snapshot.battery_soc_pct !== null && data.snapshot.battery_soc_pct < 85 ? "destructive" : "secondary"}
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
          <TodayChart points={data.today.points} />
        </ChartPanel>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <ChartPanel title="Recent Daily Energy" description="Last 60 stored local days with solar and load kWh.">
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
        <TabsList>
          <TabsTrigger value="history">
            <ChartLineIcon data-icon="inline-start" />
            History
          </TabsTrigger>
          <TabsTrigger value="quality">
            <DatabaseIcon data-icon="inline-start" />
            Data Quality
          </TabsTrigger>
          <TabsTrigger value="unusual">
            <TableIcon data-icon="inline-start" />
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
          <ChartPanel title="Coverage" description="Daily sample coverage. The reference line marks 90%.">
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

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
        ))}
      </section>
      <section className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-[360px] w-full" />
        <Skeleton className="h-[360px] w-full" />
      </section>
    </div>
  )
}

function FreshnessBadge({ snapshot }: { snapshot: Snapshot }) {
  if (snapshot.online === false) {
    return <Badge variant="destructive">Offline</Badge>
  }

  return (
    <Badge variant={snapshot.stale ? "destructive" : "secondary"}>
      {snapshot.stale ? "Stale" : "Fresh"}: {ageLabel(snapshot.age_seconds)}
    </Badge>
  )
}

function MetricCard({
  label,
  value,
  detail,
  badge,
  badgeVariant,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  badge: string
  badgeVariant: "default" | "secondary" | "destructive" | "outline"
  icon: LucideIcon
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
        <CardAction>
          <Badge variant={badgeVariant}>
            <Icon data-icon="inline-start" />
            {badge}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  )
}

function ChartPanel({
  title,
  description,
  action,
  children,
}: {
  title: string
  description: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function CurrentPowerChart({ snapshot }: { snapshot: Snapshot }) {
  const batteryLabel = snapshot.battery_net_w >= 0 ? "Battery charge" : "Battery discharge"
  const gridLabel = snapshot.grid_w >= 0 ? "Grid import" : "Grid export"
  const rows = [
    {
      name: "Solar",
      value: toKw(snapshot.solar_input_w),
      fill: "var(--chart-solar)",
    },
    {
      name: "Load",
      value: toKw(snapshot.load_w),
      fill: "var(--chart-load)",
    },
    {
      name: batteryLabel,
      value: toKw(snapshot.battery_net_w),
      fill: snapshot.battery_net_w >= 0 ? "var(--chart-battery)" : "var(--chart-discharge)",
    },
    {
      name: gridLabel,
      value: toKw(snapshot.grid_w),
      fill: "var(--chart-grid)",
    },
  ]
  const maxAbs = Math.max(0.5, ...rows.map((row) => Math.abs(row.value)))

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
      <ChartContainer config={currentPowerConfig} className="h-[280px] w-full">
        <BarChart accessibilityLayer data={rows} layout="vertical" margin={{ left: 8, right: 24, top: 8, bottom: 8 }}>
          <CartesianGrid horizontal={false} />
          <XAxis
            type="number"
            domain={[-maxAbs, maxAbs]}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${formatNumber(Number(value), 1)} kW`}
          />
          <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={118} />
          <ReferenceLine x={0} stroke="var(--border)" />
          <ChartTooltip content={<ChartTooltipContent hideLabel />} />
          <Bar dataKey="value" radius={4}>
            {rows.map((row) => (
              <Cell key={row.name} fill={row.fill} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
      <BatteryGauge snapshot={snapshot} />
    </div>
  )
}

function BatteryGauge({ snapshot }: { snapshot: Snapshot }) {
  const soc = clamp(snapshot.battery_soc_pct ?? 0, 0, 100)
  const data = [{ name: "SOC", value: soc, fill: "var(--chart-battery)" }]

  return (
    <div className="relative min-h-[220px]">
      <ChartContainer config={currentPowerConfig} className="h-[220px] w-full">
        <RadialBarChart data={data} startAngle={90} endAngle={450} innerRadius="68%" outerRadius="92%">
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" background cornerRadius={8} fill="var(--chart-battery)" />
        </RadialBarChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
        <div className="text-3xl font-medium tabular-nums">{formatPercent(snapshot.battery_soc_pct)}</div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <BatteryChargingIcon className="size-4" />
          {snapshot.battery_net_w >= 0 ? "Charging" : "Discharging"}
        </div>
      </div>
    </div>
  )
}

function TodayChart({ points }: { points: TodayPoint[] }) {
  if (points.length === 0) {
    return <ChartEmpty title="No samples today" description="Today has no history rows in local storage yet." />
  }

  const rows = points.map((point) => ({
    timestamp_ms: point.timestamp_ms,
    solar_kw: toKw(point.solar_input_w),
    load_kw: toKw(point.load_w),
    charge_kw: toKw(point.battery_charge_w),
    discharge_kw: toKw(point.battery_discharge_w),
    soc: point.soc ?? null,
  }))

  return (
    <ChartContainer config={todayChartConfig} className="h-[340px] w-full">
      <LineChart accessibilityLayer data={rows} margin={{ left: 0, right: 0, top: 10, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="timestamp_ms"
          type="number"
          domain={["dataMin", "dataMax"]}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => formatTime(Number(value))}
        />
        <YAxis
          yAxisId="power"
          tickLine={false}
          axisLine={false}
          width={48}
          tickFormatter={(value) => `${formatNumber(Number(value), 1)} kW`}
        />
        <YAxis
          yAxisId="soc"
          orientation="right"
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          width={40}
          tickFormatter={(value) => `${Math.round(Number(value))}%`}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => {
                const timestamp = payload[0]?.payload?.timestamp_ms
                return typeof timestamp === "number" ? formatTime(timestamp) : "Sample"
              }}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Line yAxisId="power" type="monotone" dataKey="solar_kw" stroke="var(--color-solar_kw)" strokeWidth={2} dot={false} />
        <Line yAxisId="power" type="monotone" dataKey="load_kw" stroke="var(--color-load_kw)" strokeWidth={2} dot={false} />
        <Line yAxisId="power" type="monotone" dataKey="charge_kw" stroke="var(--color-charge_kw)" strokeWidth={2} dot={false} />
        <Line yAxisId="power" type="monotone" dataKey="discharge_kw" stroke="var(--color-discharge_kw)" strokeWidth={2} dot={false} />
        <Line yAxisId="soc" type="monotone" dataKey="soc" stroke="var(--color-soc)" strokeWidth={2} dot={false} connectNulls />
      </LineChart>
    </ChartContainer>
  )
}

function DailyEnergyChart({ days }: { days: DailyRow[] }) {
  const rows = days
    .filter((day) => day.solar_kwh !== null || day.load_kwh !== null)
    .slice(-60)
    .map((day) => ({
      date: day.date,
      label: formatDate(day.date),
      solar_kwh: roundForChart(day.solar_kwh),
      load_kwh: roundForChart(day.load_kwh),
    }))

  if (rows.length === 0) {
    return <ChartEmpty title="No daily energy" description="Daily energy summaries are not available yet." />
  }

  return (
    <ChartContainer config={energyChartConfig} className="h-[330px] w-full">
      <BarChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(value) => `${formatNumber(Number(value), 0)}`} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="solar_kwh" fill="var(--color-solar_kwh)" radius={4} />
        <Bar dataKey="load_kwh" fill="var(--color-load_kwh)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}

function BatteryHistoryChart({ days }: { days: DashboardData["battery"]["days"] }) {
  const rows = days
    .filter((day) => day.min_soc !== null || day.max_soc !== null)
    .slice(-90)
    .map((day) => ({
      date: day.date,
      label: formatDate(day.date),
      min_soc: day.min_soc,
      max_soc: day.max_soc,
    }))

  if (rows.length === 0) {
    return <ChartEmpty title="No battery history" description="Battery state of charge rows are not available yet." />
  }

  return (
    <ChartContainer config={batteryChartConfig} className="h-[300px] w-full">
      <AreaChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} width={42} tickFormatter={(value) => `${Math.round(Number(value))}%`} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Area type="monotone" dataKey="max_soc" stroke="var(--color-max_soc)" fill="var(--color-max_soc)" fillOpacity={0.14} />
        <Area type="monotone" dataKey="min_soc" stroke="var(--color-min_soc)" fill="var(--color-min_soc)" fillOpacity={0.08} />
      </AreaChart>
    </ChartContainer>
  )
}

function MonthlyEnergyChart({ data }: { data: DashboardData }) {
  const rows = data.monthly.months.map((month) => ({
    month: month.month,
    label: formatMonth(month.month),
    solar_kwh: roundForChart(month.solar_kwh),
    load_kwh: roundForChart(month.load_kwh),
  }))

  if (rows.length === 0) {
    return <ChartEmpty title="No monthly energy" description="Monthly summaries are not available yet." />
  }

  return (
    <ChartContainer config={energyChartConfig} className="h-[330px] w-full">
      <BarChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={54} tickFormatter={(value) => `${formatNumber(Number(value), 0)}`} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="solar_kwh" fill="var(--color-solar_kwh)" radius={4} />
        <Bar dataKey="load_kwh" fill="var(--color-load_kwh)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}

function YtdChart({ data }: { data: DashboardData }) {
  const rows = data.monthly.ytd.map((point) => ({
    date: point.date,
    label: formatDate(point.date),
    solar_kwh: roundForChart(point.solar_kwh),
    load_kwh: roundForChart(point.load_kwh),
  }))

  if (rows.length === 0) {
    return <ChartEmpty title="No YTD trend" description="Cumulative energy rows are not available yet." />
  }

  return (
    <ChartContainer config={ytdChartConfig} className="h-[330px] w-full">
      <LineChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tickLine={false} axisLine={false} width={58} tickFormatter={(value) => `${formatNumber(Number(value), 0)}`} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Line type="monotone" dataKey="solar_kwh" stroke="var(--color-solar_kwh)" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="load_kwh" stroke="var(--color-load_kwh)" strokeWidth={2} dot={false} />
      </LineChart>
    </ChartContainer>
  )
}

function QualityChart({ data }: { data: DashboardData }) {
  const rows = data.quality.days.slice(-120).map((day) => ({
    date: day.date,
    label: formatDate(day.date),
    coverage_pct: roundForChart(day.coverage_pct),
  }))

  if (rows.length === 0) {
    return <ChartEmpty title="No coverage rows" description="Data quality summaries are not available yet." />
  }

  return (
    <ChartContainer config={qualityChartConfig} className="h-[330px] w-full">
      <BarChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} width={42} tickFormatter={(value) => `${Math.round(Number(value))}%`} />
        <ReferenceLine y={90} stroke="var(--chart-battery)" strokeDasharray="4 4" />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="coverage_pct" fill="var(--color-coverage_pct)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}

function QualitySummary({ data }: { data: DashboardData }) {
  const coverageAverage = average(data.quality.days.map((day) => day.coverage_pct))
  const partialDays = data.quality.days.filter((day) => day.partial).length

  return (
    <Card>
      <CardHeader>
        <CardTitle>Source Coverage</CardTitle>
        <CardDescription>SQLite history sample coverage and freshness.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4">
          <MetricDefinition label="Samples" value={formatNumber(data.quality.sample_count, 0)} />
          <MetricDefinition label="Average coverage" value={formatPercent(coverageAverage)} />
          <MetricDefinition label="Partial days" value={formatNumber(partialDays, 0)} />
          <MetricDefinition label="First sample" value={formatNullableDateTime(data.quality.first_sample_utc)} />
          <MetricDefinition label="Latest sample" value={formatNullableDateTime(data.quality.last_sample_utc)} />
          <MetricDefinition label="Latest sample age" value={ageLabel(data.quality.latest_sample_age_seconds)} />
        </dl>
      </CardContent>
    </Card>
  )
}

function MetricDefinition({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  )
}

function UnusualDaysTable({ data }: { data: DashboardData }) {
  const rows = [
    unusualRow("Best solar", data.unusual.top_solar_days[0], "Solar", data.unusual.top_solar_days[0]?.solar_kwh, "kWh"),
    unusualRow("Lowest solar", data.unusual.low_solar_days[0], "Solar", data.unusual.low_solar_days[0]?.solar_kwh, "kWh"),
    unusualRow("Highest load", data.unusual.high_load_days[0], "Load", data.unusual.high_load_days[0]?.load_kwh, "kWh"),
    unusualRow("Load spike", data.unusual.largest_load_spikes[0], "Peak load", data.unusual.largest_load_spikes[0]?.peak_load_w, "W"),
    unusualRow("Lowest SOC", data.unusual.lowest_soc_days[0], "Min SOC", data.unusual.lowest_soc_days[0]?.min_soc, "%"),
    unusualRow("Longest gap", data.unusual.longest_gap_days[0], "Gap", data.unusual.longest_gap_days[0]?.longest_gap_seconds, "seconds"),
    unusualRow(
      "Solar surplus",
      data.unusual.solar_surplus_days[0],
      "Margin",
      data.unusual.solar_surplus_days[0]?.solar_load_margin_kwh,
      "kWh"
    ),
    unusualRow(
      "Solar deficit",
      data.unusual.solar_deficit_days[0],
      "Margin",
      data.unusual.solar_deficit_days[0]?.solar_load_margin_kwh,
      "kWh"
    ),
  ].filter((row) => row.day)

  if (rows.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unusual Days</CardTitle>
          <CardDescription>Not enough complete historical days to rank outliers.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartEmpty title="No unusual days" description="Complete daily rows are required for this table." />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Unusual Days</CardTitle>
        <CardDescription>Highest and lowest ranked historical days from complete summaries.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Signal</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Metric</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead className="text-right">Coverage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.signal}>
                <TableCell>
                  <Badge variant="outline">{row.signal}</Badge>
                </TableCell>
                <TableCell>{row.day?.date}</TableCell>
                <TableCell>{row.metric}</TableCell>
                <TableCell className="text-right tabular-nums">{row.formattedValue}</TableCell>
                <TableCell className="text-right tabular-nums">{formatPercent(row.day?.coverage_pct)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function ChartEmpty({ title, description }: { title: string; description: string }) {
  return (
    <Empty className="min-h-[260px] border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <DatabaseIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function buildSummary(data: DashboardData) {
  const daysWithEnergy = data.daily.days.filter((day) => day.solar_kwh !== null || day.load_kwh !== null)
  const totalSolarKwh = sum(daysWithEnergy.map((day) => day.solar_kwh ?? 0))
  const totalLoadKwh = sum(daysWithEnergy.map((day) => day.load_kwh ?? 0))
  const solarLoadRatio = totalLoadKwh > 0 ? `${formatNumber((totalSolarKwh / totalLoadKwh) * 100, 0)}% of load` : "No load"
  const recentLoadAverage = average(daysWithEnergy.slice(-14).map((day) => day.load_kwh ?? 0))

  return {
    dayCount: daysWithEnergy.length,
    totalSolarKwh,
    totalLoadKwh,
    solarLoadRatio,
    loadPressure: recentLoadAverage === null ? "No baseline" : `${formatKwh(recentLoadAverage)} avg`,
  }
}

function unusualRow(
  signal: string,
  day: DailyRow | undefined,
  metric: string,
  value: number | null | undefined,
  unit: "kWh" | "W" | "%" | "seconds"
) {
  let formattedValue = "n/a"

  if (unit === "kWh") {
    formattedValue = formatKwh(value)
  } else if (unit === "W") {
    formattedValue = formatWatts(value ?? null)
  } else if (unit === "%") {
    formattedValue = formatPercent(value ?? null)
  } else if (unit === "seconds") {
    formattedValue = formatDuration(value ?? null)
  }

  return {
    signal,
    day,
    metric,
    formattedValue,
  }
}

function formatWatts(value: number | null | undefined) {
  if (!isFiniteNumber(value)) {
    return "n/a"
  }

  const abs = Math.abs(value)
  if (abs >= 1000) {
    return `${formatNumber(value / 1000, 1)} kW`
  }

  return `${formatNumber(value, 0)} W`
}

function formatKwh(value: number | null | undefined) {
  if (!isFiniteNumber(value)) {
    return "n/a"
  }

  return `${formatNumber(value, 1)} kWh`
}

function formatPercent(value: number | null | undefined) {
  if (!isFiniteNumber(value)) {
    return "n/a"
  }

  return `${formatNumber(value, 1)}%`
}

function formatNumber(value: number | null | undefined, maximumFractionDigits = 1) {
  if (!isFiniteNumber(value)) {
    return "n/a"
  }

  return value.toLocaleString(undefined, { maximumFractionDigits })
}

function formatDuration(seconds: number | null | undefined) {
  if (!isFiniteNumber(seconds)) {
    return "n/a"
  }

  if (seconds < 60) {
    return `${Math.round(seconds)} sec`
  }

  if (seconds < 3600) {
    return `${formatNumber(seconds / 60, 1)} min`
  }

  return `${formatNumber(seconds / 3600, 1)} hr`
}

function ageLabel(seconds: number | null | undefined) {
  if (!isFiniteNumber(seconds)) {
    return "unknown age"
  }

  if (seconds < 60) {
    return "<1 min old"
  }

  if (seconds < 3600) {
    return `${Math.round(seconds / 60)} min old`
  }

  if (seconds < 86400) {
    return `${formatNumber(seconds / 3600, 1)} hr old`
  }

  return `${formatNumber(seconds / 86400, 1)} days old`
}

function formatDate(value: string) {
  return dateLabelFormatter.format(new Date(`${value}T00:00:00`))
}

function formatMonth(value: string) {
  return monthLabelFormatter.format(new Date(`${value}-01T00:00:00`))
}

function formatTime(value: number) {
  const date = new Date(value)
  if (!Number.isFinite(value) || Number.isNaN(date.getTime())) {
    return "n/a"
  }

  return timeLabelFormatter.format(date)
}

function formatDateTime(value: string) {
  return dateTimeFormatter.format(new Date(value))
}

function formatNullableDateTime(value: string | null) {
  return value ? formatDateTime(value) : "n/a"
}

function gridState(value: number) {
  if (value > 0) {
    return "importing"
  }

  if (value < 0) {
    return "exporting"
  }

  return "idle"
}

function roundForChart(value: number | null | undefined) {
  return isFiniteNumber(value) ? Number(value.toFixed(2)) : 0
}

function toKw(value: number) {
  return Number((value / 1000).toFixed(2))
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value))
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

function average(values: number[]) {
  const finiteValues = values.filter(isFiniteNumber)
  if (finiteValues.length === 0) {
    return null
  }

  return sum(finiteValues) / finiteValues.length
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

export default App
