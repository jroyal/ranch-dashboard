import { activePoint, isolatedPoint, squarePoint } from "@/components/chart-points"
import { ArrowDown } from "lucide-react"
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts"
import { ChartContainer } from "@/components/ui/chart"
import { amount, dateTime, localTime, displayUnit, displayValue } from "./format"
import type { Observation, StationSensor } from "./types"

const config = { value: { label: "Measurement", color: "var(--chart-1)" } }
const directions = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW",
]

export function compassDirection(degrees: number) {
  return directions[Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16]
}

export function WindCompass({ direction }: { direction: number | null }) {
  const valid = direction != null && Number.isFinite(direction)
  return (
    <div className="flex flex-wrap items-center justify-center gap-5 rounded-xl bg-muted/40 p-4">
      <div
        aria-hidden="true"
        className="relative size-36 rounded-full border-2 border-border bg-background"
      >
        <span className="absolute top-1 left-1/2 -translate-x-1/2 text-xs font-semibold">N</span>
        <span className="absolute top-1/2 right-1 -translate-y-1/2 text-xs">E</span>
        <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-xs">S</span>
        <span className="absolute top-1/2 left-1 -translate-y-1/2 text-xs">W</span>
        <div className="absolute inset-6 rounded-full border border-dashed border-border" />
        {valid && (
          <div
            className="absolute inset-7 flex items-center justify-center"
            style={{ transform: `rotate(${direction}deg)` }}
          >
            <ArrowDown className="size-20 text-violet-500" strokeWidth={2.5} />
          </div>
        )}
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Wind from</p>
        <p className="text-2xl font-semibold">{valid ? compassDirection(direction) : "Unknown"}</p>
        <p className="text-sm text-muted-foreground">
          {valid ? amount(direction, "°") : "No direction reading"}
        </p>
      </div>
    </div>
  )
}

function SensorHistory({ sensor, timezone }: { sensor: StationSensor; timezone: string }) {
  const labels: Record<string, string> = {
    battery_state_code: "Battery status",
    rain_day_mm: "Daily rain",
    rain_month_mm: "Monthly rain",
    rain_week_mm: "Weekly rain",
    rain_year_mm: "Yearly rain",
    rain_total_mm: "Total rainfall",
    rain_event_mm: "Rain this event",
    rain_rate_mm_h: "Rain rate",
    solar_irradiance_w_m2: "Solar radiation",
    wind_direction_deg: "Wind direction",
    air_temperature_c: "Temperature",
    relative_humidity_pct: "Humidity",
    wind_gust_mps: "Gusts",
    wind_speed_mps: "Wind speed",
  }
  const label = labels[sensor.metric] ?? sensor.label
  const unit = displayUnit(sensor.unit)
  const direction = sensor.metric === "wind_direction_deg" || sensor.unit === "degree"
  const rainfall = sensor.metric === "rain_rate_mm_h"
  const points = sensor.history
    .map(({ observed_at, value }) => ({
      time: Date.parse(observed_at),
      value: displayValue(value, sensor.unit),
    }))
    .filter(({ time }) => Number.isFinite(time))
    .sort((a, b) => a.time - b.time)
  const interval = 86_400_000 / Math.max(sensor.expected_bins, 1)
  const chartPoints = points.flatMap((point, index) => {
    const previous = points[index - 1]
    return previous && point.time - previous.time > interval * 1.5
      ? [{ time: previous.time + interval, value: null }, point]
      : [point]
  })
  const observed = points.filter(({ value }) => value != null)
  const latest = displayValue(sensor.value, sensor.unit)
  const tick = (value: number) =>
    localTime(new Date(value).toISOString(), timezone, { hour: "numeric", minute: "2-digit" })
  const chartAxes = (
    <>
      <CartesianGrid vertical={false} strokeDasharray="3 4" />
      <XAxis
        dataKey="time"
        type="number"
        domain={["dataMin", "dataMax"]}
        tickFormatter={tick}
        tickLine={false}
        minTickGap={35}
      />
      <YAxis domain={direction ? [0, 360] : ["auto", "auto"]} width={44} tickLine={false} />
      <Tooltip
        labelFormatter={(time) => dateTime(new Date(Number(time)).toISOString(), timezone)}
        formatter={(value) => [amount(typeof value === "number" ? value : null, unit), label]}
        contentStyle={{
          background: "var(--popover)",
          color: "var(--popover-foreground)",
          borderColor: "var(--border)",
          borderRadius: 8,
        }}
      />
    </>
  )
  return (
    <section className="min-w-0 space-y-3 py-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4
          className="tile-label"
          title={
            sensor.metric === "vapor_pressure_deficit_kpa"
              ? "Higher values mean the air can draw more moisture from plants and soil."
              : undefined
          }
        >
          {label}
          {unit && <span className="text-xs font-normal text-muted-foreground">{unit}</span>}
        </h4>
      </div>
      {direction && <WindCompass direction={latest} />}
      {observed.length === 0 ? (
        <p className="text-sm text-muted-foreground">No history available.</p>
      ) : (
        <>
          {observed.length === 1 && (
            <span className="text-xs text-muted-foreground">{amount(observed[0].value, unit)}</span>
          )}
          <ChartContainer
            config={config}
            className="h-44 w-full aspect-auto"
            aria-label={`${label} history in ${unit}`}
          >
            {rainfall ? (
              <BarChart data={chartPoints} accessibilityLayer>
                {chartAxes}
                <Bar
                  dataKey="value"
                  fill="var(--color-value)"
                  isAnimationActive={false}
                  maxBarSize={12}
                />
              </BarChart>
            ) : (
              <LineChart data={chartPoints} accessibilityLayer>
                {chartAxes}
                <Line
                  dataKey="value"
                  type="linear"
                  stroke={direction ? "#8b5cf6" : "var(--color-value)"}
                  strokeWidth={direction ? 0 : 2}
                  dot={direction ? squarePoint : isolatedPoint}
                  activeDot={activePoint}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </LineChart>
            )}
          </ChartContainer>
        </>
      )}
    </section>
  )
}

export function SensorDetails({
  observation,
  timezone,
  keys,
}: {
  observation: Observation
  timezone: string
  keys: string[]
}) {
  const sensors = (observation.sensors ?? []).filter((sensor) => keys.includes(sensor.key))
  if (sensors.length === 0)
    return <p className="text-sm text-muted-foreground">No sensor history available.</p>
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <p className="col-span-full text-xs text-muted-foreground">Last 24 hours</p>
      {sensors.map((sensor) => (
        <SensorHistory key={sensor.key} sensor={sensor} timezone={timezone} />
      ))}
    </div>
  )
}
