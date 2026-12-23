import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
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
import { toKw, formatNumber, formatTime, withChartGaps } from "./format"
import { ChartEmpty, isolatedPoint, activePoint } from "./panels"

const currentPowerConfig = {
  value: {
    label: "Power",
    color: "var(--chart-solar)",
  },
} satisfies ChartConfig

const todayChartConfig = {
  solarPower: {
    label: "Solar power",
    color: "var(--chart-solar)",
  },
  ranchUse: {
    label: "Ranch use",
    color: "var(--chart-load)",
  },
  charge_kw: {
    label: "Charging",
    color: "var(--chart-battery)",
  },
  discharge_kw: {
    label: "Battery supply",
    color: "var(--chart-discharge)",
  },
  soc: {
    label: "Battery level",
    color: "var(--chart-soc)",
  },
} satisfies ChartConfig
export function CurrentPowerChart({ snapshot }: { snapshot: Snapshot }) {
  const batteryLabel = snapshot.battery_net_w >= 0 ? "Battery charge" : "Battery discharge"
  const gridLabel = snapshot.grid_w >= 0 ? "Grid import" : "Grid export"
  const rows = [
    {
      name: "Solar",
      value: snapshot.solar_input_w,
      fill: "var(--chart-solar)",
    },
    {
      name: "Ranch use",
      value: snapshot.load_w,
      fill: "var(--chart-load)",
    },
    {
      name: batteryLabel,
      value: snapshot.battery_net_w,
      fill: snapshot.battery_net_w >= 0 ? "var(--chart-battery)" : "var(--chart-discharge)",
    },
    {
      name: gridLabel,
      value: snapshot.grid_w,
      fill: "var(--chart-grid)",
    },
  ]
    .filter((row) => Number.isFinite(row.value))
    .map((row) => ({ ...row, value: toKw(row.value) }))
  if (!rows.length) return <ChartEmpty title="No power readings" />
  const maxAbs = Math.max(0.5, ...rows.map((row) => Math.abs(row.value)))

  return (
    <div className="min-w-0">
      <ChartContainer config={currentPowerConfig} className="h-[280px] w-full min-w-0 aspect-auto">
        <BarChart
          accessibilityLayer
          data={rows}
          layout="vertical"
          margin={{ left: 0, right: 12, top: 8, bottom: 8 }}
        >
          <CartesianGrid horizontal={false} />
          <XAxis
            type="number"
            domain={[-maxAbs, maxAbs]}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${formatNumber(Number(value), 1)} kW`}
          />
          <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={104} />
          <ReferenceLine x={0} stroke="var(--border)" />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value) => <span>{formatNumber(Number(value), 2)} kW</span>}
              />
            }
          />
          <Bar dataKey="value" isAnimationActive={false}>
            {rows.map((row) => (
              <Cell key={row.name} fill={row.fill} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  )
}

export function TodayChart({
  points,
  timezone,
  detailed = false,
}: {
  points: TodayPoint[]
  timezone: string
  detailed?: boolean
}) {
  if (points.length === 0) {
    return <ChartEmpty title="No readings today" />
  }

  const readings = points.map((point) => ({
    timestamp_ms: point.timestamp_ms,
    solarPower: detailed ? toKw(point.solar_input_w) : point.solar_input_w,
    ranchUse: detailed ? toKw(point.load_w) : point.load_w,
    charge_kw: toKw(point.battery_charge_w),
    discharge_kw: toKw(point.battery_discharge_w),
    soc: point.soc ?? null,
  }))

  const rows = withChartGaps(
    readings,
    (point) => point.timestamp_ms,
    10 * 60_000,
    (timestamp_ms) => ({
      timestamp_ms,
      solarPower: null,
      ranchUse: null,
      charge_kw: null,
      discharge_kw: null,
      soc: null,
    })
  )
  return (
    <ChartContainer config={todayChartConfig} className="h-64 w-full min-w-0 aspect-auto sm:h-80">
      <LineChart accessibilityLayer data={rows} margin={{ left: 0, right: 0, top: 10, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="timestamp_ms"
          type="number"
          domain={
            rows.length === 1
              ? [rows[0].timestamp_ms - 60_000, rows[0].timestamp_ms + 60_000]
              : ["dataMin", "dataMax"]
          }
          ticks={rows.length === 1 ? [rows[0].timestamp_ms] : undefined}
          minTickGap={18}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => formatTime(Number(value), timezone)}
        />
        <YAxis
          yAxisId="power"
          tickLine={false}
          axisLine={false}
          width={74}
          tickFormatter={(value) =>
            detailed
              ? `${formatNumber(Number(value), 1)} kW`
              : `${formatNumber(Number(value), 0)} W`
          }
        />
        {detailed && (
          <YAxis
            yAxisId="soc"
            orientation="right"
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            width={40}
            tickFormatter={(value) => `${Math.round(Number(value))}%`}
          />
        )}
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, key) => (
                <span className="flex w-full justify-between gap-3 tabular-nums">
                  <span>{todayChartConfig[key as keyof typeof todayChartConfig]?.label}</span>
                  <strong>
                    {formatNumber(Number(value), detailed ? 2 : 0)}
                    {key === "soc" ? "%" : detailed ? " kW" : " W"}
                  </strong>
                </span>
              )}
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
          type="linear"
          dataKey="solarPower"
          stroke="var(--color-solarPower)"
          strokeWidth={2}
          dot={isolatedPoint}
          activeDot={activePoint}
          isAnimationActive={false}
        />
        <Line
          yAxisId="power"
          type="linear"
          dataKey="ranchUse"
          stroke="var(--color-ranchUse)"
          strokeWidth={2}
          dot={isolatedPoint}
          activeDot={activePoint}
          isAnimationActive={false}
        />
        {detailed && (
          <>
            <Line
              yAxisId="power"
              type="linear"
              dataKey="charge_kw"
              stroke="var(--color-charge_kw)"
              strokeWidth={2}
              dot={isolatedPoint}
              activeDot={activePoint}
              isAnimationActive={false}
            />
            <Line
              yAxisId="power"
              type="linear"
              dataKey="discharge_kw"
              stroke="var(--color-discharge_kw)"
              strokeWidth={2}
              dot={isolatedPoint}
              activeDot={activePoint}
              isAnimationActive={false}
            />
            <Line
              yAxisId="soc"
              type="linear"
              dataKey="soc"
              stroke="var(--color-soc)"
              strokeWidth={2}
              dot={isolatedPoint}
              activeDot={activePoint}
              isAnimationActive={false}
            />
          </>
        )}
      </LineChart>
    </ChartContainer>
  )
}
