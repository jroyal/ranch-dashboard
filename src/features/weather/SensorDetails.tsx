import { ArrowDown } from "lucide-react"
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts"
import { ChartContainer } from "@/components/ui/chart"
import { amount, dateTime, localTime } from "./format"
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

function displayUnit(unit: string) {
  if (unit === "C" || unit === "°C") return "°F"
  if (unit === "m/s") return "mph"
  if (unit === "degree") return "°"
  if (unit === "W/m2") return "W/m²"
  return unit
}

function displayValue(value: number | null, unit: string) {
  if (value == null || !Number.isFinite(value)) return null
  if (unit === "C" || unit === "°C") return value * 1.8 + 32
  if (unit === "m/s") return value * 2.236936
  return value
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
        formatter={(value) => [
          amount(typeof value === "number" ? value : null, unit),
          sensor.label,
        ]}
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
    <section className="min-w-0 space-y-3 rounded-xl border bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-medium">{sensor.label}</h3>
        <span className="font-semibold tabular-nums">{amount(latest, unit)}</span>
      </div>
      <p className="text-xs text-muted-foreground">
        Last reading {dateTime(sensor.observed_at, timezone)}
      </p>
      {sensor.metric === "vapor_pressure_deficit_kpa" && (
        <p className="text-sm text-muted-foreground">
          Higher numbers mean the air can draw more moisture from plants and soil. Lower numbers
          mean the air has less room for moisture.
        </p>
      )}
      {direction && <WindCompass direction={latest} />}
      <p className="text-xs text-muted-foreground">
        Last 24 hours · {sensor.occupied_bins} of {sensor.expected_bins} intervals with data
      </p>
      {observed.length < 2 ? (
        <p className="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
          {observed.length === 0
            ? "No history available."
            : "Only one historical reading is available."}
        </p>
      ) : (
        <ChartContainer
          config={config}
          className="h-44 w-full aspect-auto"
          aria-label={`${sensor.label} history in ${unit}`}
        >
          {rainfall ? (
            <BarChart data={chartPoints} accessibilityLayer>
              {chartAxes}
              <Bar
                dataKey="value"
                fill="var(--color-value)"
                isAnimationActive={false}
                radius={[2, 2, 0, 0]}
              />
            </BarChart>
          ) : (
            <LineChart data={chartPoints} accessibilityLayer>
              {chartAxes}
              <Line
                dataKey="value"
                type={sensor.kind === "state" ? "stepAfter" : "linear"}
                stroke={direction ? "#8b5cf6" : "var(--color-value)"}
                strokeWidth={direction ? 0 : 2}
                dot={direction || observed.length < 12}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          )}
        </ChartContainer>
      )}
      {observed.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer font-medium text-muted-foreground">
            Historical readings ({observed.length})
          </summary>
          <div className="mt-2 max-h-48 overflow-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className="py-1">Local time</th>
                  <th className="text-right">Reading</th>
                </tr>
              </thead>
              <tbody>
                {observed.map(({ time, value }) => (
                  <tr key={time} className="border-t">
                    <td className="py-1">{dateTime(new Date(time).toISOString(), timezone)}</td>
                    <td className="text-right tabular-nums">{amount(value, unit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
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
      {sensors.map((sensor) => (
        <SensorHistory key={sensor.key} sensor={sensor} timezone={timezone} />
      ))}
    </div>
  )
}
