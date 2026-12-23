import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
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
import type { DashboardData, DailyRow } from "@/types"
import { formatDate, formatMonth, roundForChart, formatNumber, withChartGaps } from "./format"
import { ChartEmpty, isolatedPoint, activePoint } from "./panels"

const energyChartConfig = {
  solar_kwh: {
    label: "Solar (kWh)",
    color: "var(--chart-solar)",
  },
  load_kwh: {
    label: "Ranch use (kWh)",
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

const qualityChartConfig = {
  coverage_pct: {
    label: "Coverage",
    color: "var(--chart-quality)",
  },
} satisfies ChartConfig
export function DailyEnergyChart({ days }: { days: DailyRow[] }) {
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
    return <ChartEmpty title="No daily energy" />
  }

  return (
    <ChartContainer config={energyChartConfig} className="h-60 w-full min-w-0 aspect-auto sm:h-72">
      <BarChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={48}
          tickFormatter={(value) => `${formatNumber(Number(value), 0)}`}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="solar_kwh" fill="var(--color-solar_kwh)" isAnimationActive={false} />
        <Bar dataKey="load_kwh" fill="var(--color-load_kwh)" isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  )
}

export function BatteryHistoryChart({ days }: { days: DashboardData["battery"]["days"] }) {
  const readings = days
    .filter((day) => day.min_soc !== null || day.max_soc !== null)
    .slice(-90)
    .map((day) => ({
      date: day.date,
      label: formatDate(day.date),
      min_soc: day.min_soc,
      max_soc: day.max_soc,
    }))

  const rows = withChartGaps(
    readings,
    (row) => Date.parse(row.date),
    86_400_000,
    (time) => ({
      date: new Date(time).toISOString().slice(0, 10),
      label: "",
      min_soc: null,
      max_soc: null,
    })
  )
  if (rows.length === 0) {
    return <ChartEmpty title="No battery history" />
  }

  return (
    <ChartContainer config={batteryChartConfig} className="h-60 w-full min-w-0 aspect-auto sm:h-72">
      <AreaChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          width={42}
          tickFormatter={(value) => `${Math.round(Number(value))}%`}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Area
          dot={isolatedPoint}
          activeDot={activePoint}
          isAnimationActive={false}
          type="linear"
          dataKey="max_soc"
          stroke="var(--color-max_soc)"
          fill="var(--color-max_soc)"
          fillOpacity={0.14}
        />
        <Area
          dot={isolatedPoint}
          activeDot={activePoint}
          isAnimationActive={false}
          type="linear"
          dataKey="min_soc"
          stroke="var(--color-min_soc)"
          fill="var(--color-min_soc)"
          fillOpacity={0.08}
        />
      </AreaChart>
    </ChartContainer>
  )
}

export function MonthlyEnergyChart({ data }: { data: DashboardData }) {
  const rows = data.monthly.months.map((month) => ({
    month: month.month,
    label: formatMonth(month.month),
    solar_kwh: roundForChart(month.solar_kwh),
    load_kwh: roundForChart(month.load_kwh),
  }))

  if (rows.length === 0) {
    return <ChartEmpty title="No monthly energy" />
  }

  return (
    <ChartContainer config={energyChartConfig} className="h-60 w-full min-w-0 aspect-auto sm:h-72">
      <BarChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={54}
          tickFormatter={(value) => `${formatNumber(Number(value), 0)}`}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="solar_kwh" fill="var(--color-solar_kwh)" isAnimationActive={false} />
        <Bar dataKey="load_kwh" fill="var(--color-load_kwh)" isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  )
}

export function YtdChart({ data }: { data: DashboardData }) {
  const readings = data.monthly.ytd.map((point) => ({
    date: point.date,
    label: formatDate(point.date),
    solar_kwh: roundForChart(point.solar_kwh),
    load_kwh: roundForChart(point.load_kwh),
  }))

  const rows = withChartGaps(
    readings,
    (row) => Date.parse(row.date),
    86_400_000,
    (time) => ({
      date: new Date(time).toISOString().slice(0, 10),
      label: "",
      solar_kwh: null,
      load_kwh: null,
    })
  )
  if (rows.length === 0) {
    return <ChartEmpty title="No energy readings this year" />
  }

  return (
    <ChartContainer config={energyChartConfig} className="h-60 w-full min-w-0 aspect-auto sm:h-72">
      <LineChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={58}
          tickFormatter={(value) => `${formatNumber(Number(value), 0)}`}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Line
          type="linear"
          dataKey="solar_kwh"
          stroke="var(--color-solar_kwh)"
          strokeWidth={2}
          dot={isolatedPoint}
          activeDot={activePoint}
          isAnimationActive={false}
        />
        <Line
          type="linear"
          dataKey="load_kwh"
          stroke="var(--color-load_kwh)"
          strokeWidth={2}
          dot={isolatedPoint}
          activeDot={activePoint}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  )
}

export function QualityChart({ data }: { data: DashboardData }) {
  const rows = data.quality.days.slice(-120).map((day) => ({
    date: day.date,
    label: formatDate(day.date),
    coverage_pct: roundForChart(day.coverage_pct),
  }))

  if (rows.length === 0) {
    return <ChartEmpty title="No coverage readings" />
  }

  return (
    <ChartContainer config={qualityChartConfig} className="h-60 w-full min-w-0 aspect-auto sm:h-72">
      <BarChart accessibilityLayer data={rows} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis
          domain={[0, 100]}
          tickLine={false}
          axisLine={false}
          width={42}
          tickFormatter={(value) => `${Math.round(Number(value))}%`}
        />
        <ReferenceLine
          y={90}
          stroke="var(--chart-battery)"
          strokeDasharray="4 4"
          label={{ value: "90%", position: "insideTopRight", fill: "var(--foreground)" }}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="coverage_pct" fill="var(--color-coverage_pct)" isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  )
}
