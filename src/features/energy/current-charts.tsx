import { BatteryChargingIcon } from "lucide-react"
import {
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
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart"
import type { Snapshot, TodayPoint } from "@/types"
import { clamp, toKw, formatNumber, formatPercent, formatTime } from "./format"
import { ChartEmpty } from "./panels"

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
export function CurrentPowerChart({ snapshot }: { snapshot: Snapshot }) {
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
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 @min-[550px]:grid-cols-[minmax(0,1fr)_180px]">
      <ChartContainer config={currentPowerConfig} className="h-[280px] w-full min-w-0 aspect-auto">
        <BarChart
          accessibilityLayer
          data={rows}
          layout="vertical"
          margin={{ left: 8, right: 24, top: 8, bottom: 8 }}
        >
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

export function BatteryGauge({ snapshot }: { snapshot: Snapshot }) {
  const soc = clamp(snapshot.battery_soc_pct ?? 0, 0, 100)
  const data = [{ name: "SOC", value: soc, fill: "var(--chart-battery)" }]

  return (
    <div className="relative min-h-[220px] min-w-0">
      <ChartContainer config={currentPowerConfig} className="h-[220px] w-full min-w-0 aspect-auto">
        <RadialBarChart
          data={data}
          startAngle={90}
          endAngle={450}
          innerRadius="68%"
          outerRadius="92%"
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" background cornerRadius={8} fill="var(--chart-battery)" />
        </RadialBarChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
        <div className="text-3xl font-medium tabular-nums">
          {formatPercent(snapshot.battery_soc_pct)}
        </div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <BatteryChargingIcon className="size-4" />
          {snapshot.battery_net_w >= 0 ? "Charging" : "Discharging"}
        </div>
      </div>
    </div>
  )
}

export function TodayChart({ points, timezone }: { points: TodayPoint[]; timezone: string }) {
  if (points.length === 0) {
    return (
      <ChartEmpty
        title="No samples today"
        description="Today has no history rows in local storage yet."
      />
    )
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
    <ChartContainer config={todayChartConfig} className="h-[340px] w-full min-w-0 aspect-auto">
      <LineChart accessibilityLayer data={rows} margin={{ left: 0, right: 0, top: 10, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="timestamp_ms"
          type="number"
          domain={["dataMin", "dataMax"]}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => formatTime(Number(value), timezone)}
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
                return typeof timestamp === "number" ? formatTime(timestamp, timezone) : "Sample"
              }}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent className="flex-wrap gap-x-3 gap-y-1" />} />
        <Line
          yAxisId="power"
          type="monotone"
          dataKey="solar_kw"
          stroke="var(--color-solar_kw)"
          strokeWidth={2}
          dot={false}
        />
        <Line
          yAxisId="power"
          type="monotone"
          dataKey="load_kw"
          stroke="var(--color-load_kw)"
          strokeWidth={2}
          dot={false}
        />
        <Line
          yAxisId="power"
          type="monotone"
          dataKey="charge_kw"
          stroke="var(--color-charge_kw)"
          strokeWidth={2}
          dot={false}
        />
        <Line
          yAxisId="power"
          type="monotone"
          dataKey="discharge_kw"
          stroke="var(--color-discharge_kw)"
          strokeWidth={2}
          dot={false}
        />
        <Line
          yAxisId="soc"
          type="monotone"
          dataKey="soc"
          stroke="var(--color-soc)"
          strokeWidth={2}
          dot={false}
          connectNulls
        />
      </LineChart>
    </ChartContainer>
  )
}
