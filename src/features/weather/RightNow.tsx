import { useId, useState } from "react"
import {
  Activity,
  Battery,
  ChevronDown,
  CloudRain,
  Droplet,
  Warehouse,
  Caravan,
  Trees,
  RadioTower,
  Sun,
  Thermometer,
  Wind,
} from "lucide-react"
import { sensorValue, stationStatusLine, measurement } from "./format"
import { SensorDetails, compassDirection } from "./SensorDetails"
import type { Observation } from "./types"

const outdoor = "outdoor_array"
const rain = "rain:traditional"
const indoor = "indoor"
const sensorKey = (stream: string, metric: string) => `${stream}/${metric}`

type WidgetIcon = typeof Wind
interface Widget {
  id: string
  title: string
  icon: WidgetIcon
  color: string
  keys: string[]
  main: string
  secondary: { key: string; label: string }[]
}

const locations = [
  {
    name: "Outdoor",
    stream: outdoor,
    icon: Trees,
    color: "bg-sky-50 text-sky-800 dark:bg-[#102632] dark:text-sky-300",
    metrics: ["air_temperature_c"],
  },
  {
    name: "Barn",
    stream: indoor,
    icon: Warehouse,
    color: "bg-amber-50 text-amber-800 dark:bg-[#2a2119] dark:text-amber-300",
    metrics: ["air_temperature_c", "relative_humidity_pct"],
  },
  {
    name: "Trailer",
    stream: "temp_humidity:1",
    icon: Caravan,
    color: "bg-violet-50 text-violet-800 dark:bg-[#211c33] dark:text-violet-300",
    metrics: ["air_temperature_c", "relative_humidity_pct", "battery_state_code"],
  },
].map((location) => ({
  id: location.stream,
  title: location.name,
  icon: location.icon,
  color: location.color,
  main: sensorKey(location.stream, "air_temperature_c"),
  secondary: [{ key: sensorKey(location.stream, "relative_humidity_pct"), label: "Humidity" }],
  keys: location.metrics.map((metric) => sensorKey(location.stream, metric)),
}))

const primaryWidgets: Widget[] = [
  {
    id: "wind",
    title: "Wind",
    icon: Wind,
    color: "bg-indigo-50 text-indigo-800 dark:bg-[#1a2039] dark:text-indigo-300",
    keys: ["wind_speed_mps", "wind_gust_mps", "wind_direction_deg"].map((metric) =>
      sensorKey(outdoor, metric)
    ),
    main: sensorKey(outdoor, "wind_speed_mps"),
    secondary: [
      { key: sensorKey(outdoor, "wind_gust_mps"), label: "Gust" },
      { key: sensorKey(outdoor, "wind_direction_deg"), label: "From" },
    ],
  },
  {
    id: "humidity",
    title: "Humidity",
    icon: Droplet,
    color: "bg-cyan-50 text-cyan-800 dark:bg-[#10282d] dark:text-cyan-300",
    keys: ["relative_humidity_pct", "vapor_pressure_deficit_kpa"].map((metric) =>
      sensorKey(outdoor, metric)
    ),
    main: sensorKey(outdoor, "relative_humidity_pct"),
    secondary: [],
  },
  {
    id: "solar",
    title: "Solar radiation",
    icon: Sun,
    color: "bg-amber-50 text-amber-800 dark:bg-[#2a2119] dark:text-amber-300",
    keys: ["solar_irradiance_w_m2", "uv_index"].map((metric) => sensorKey(outdoor, metric)),
    main: sensorKey(outdoor, "solar_irradiance_w_m2"),
    secondary: [{ key: sensorKey(outdoor, "uv_index"), label: "UV index" }],
  },
]

function currentValue(observation: Observation, key: string) {
  const sensor = observation.sensors?.find((item) => item.key === key)
  if (sensor) return sensorValue(sensor)
  const metric = key.split("/")[1]
  if (
    (key.startsWith(outdoor + "/") || key.startsWith(rain + "/")) &&
    metric in observation.measurements
  )
    return measurement(observation, metric)
  return "—"
}

function direction(observation: Observation, key: string) {
  const sensor = observation.sensors?.find((item) => item.key === key)
  const value = sensor ? sensor.value : observation.measurements.wind_direction_deg?.value
  if (value == null || !Number.isFinite(value)) return "—"
  const normalized = ((value % 360) + 360) % 360
  return `${compassDirection(normalized)} · ${Math.round(normalized) % 360}°`
}

const rainfall = [
  ["rain_day_mm", "Today"],
  ["rain_rate_mm_h", "Rain rate"],
  ["rain_event_mm", "Event"],
  ["rain_hour_mm", "Hourly"],
  ["rain_24h_mm", "Last 24h"],
  ["rain_week_mm", "Weekly"],
  ["rain_month_mm", "Monthly"],
  ["rain_year_mm", "Yearly"],
]
const rainKeys = [
  ...rainfall.map(([metric]) => sensorKey(rain, metric)),
  sensorKey(rain, "rain_total_mm"),
]

const rainWidget: Widget = {
  id: "rainfall",
  title: "Rainfall",
  icon: CloudRain,
  color: "bg-sky-50 text-sky-800 dark:bg-[#102632] dark:text-sky-300",
  keys: rainKeys,
  main: rainKeys[0],
  secondary: rainfall.slice(2).map(([metric, label]) => ({ key: sensorKey(rain, metric), label })),
}

function SensorWidget({
  widget,
  observation,
  timezone,
  open,
  onToggle,
}: {
  widget: Widget
  observation: Observation
  timezone: string
  open: boolean
  onToggle: () => void
}) {
  const id = useId()
  const Icon = widget.icon
  const isRain = widget === rainWidget
  const value = currentValue(observation, widget.main)
  const [number, ...unit] = value.replace(/%$/, " %").split(" ")
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className={`flex min-w-0 flex-col gap-2 rounded-2xl p-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-ring aria-expanded:ring-2 sm:p-4 ${widget.color}`}
      >
        <span className="flex w-full items-start gap-1.5 text-sm font-semibold leading-5">
          <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            {widget.id === "solar" ? (
              <>
                Solar<span className="max-[380px]:sr-only"> radiation</span>
              </>
            ) : widget.id === "humidity" ? (
              <>
                <span className="max-sm:sr-only">Outdoor </span>Humidity
              </>
            ) : (
              widget.title
            )}
          </span>
          <ChevronDown
            aria-hidden
            className={`ml-auto mt-0.5 size-4 shrink-0 ${open ? "rotate-180" : ""}`}
          />
        </span>
        <span
          className={
            isRain
              ? "grid w-full items-center gap-x-4 gap-y-2 lg:grid-cols-[1fr_3fr] lg:gap-6"
              : "flex flex-col gap-1.5"
          }
        >
          <span className="flex flex-wrap items-center justify-between gap-x-2 lg:flex-col lg:items-start">
            <span className="flex flex-wrap items-baseline gap-x-1 text-2xl font-bold leading-tight tracking-tight text-foreground tabular-nums sm:text-3xl">
              {number}{" "}
              {unit.length > 0 && (
                <span className="text-sm font-semibold tracking-normal">{unit.join(" ")}</span>
              )}
              {isRain && (
                <span className="ml-1 text-xs font-normal tracking-normal text-muted-foreground">
                  today
                </span>
              )}
            </span>
            {isRain && (
              <span className="text-xs leading-5">
                Rain rate{" "}
                <span className="font-medium tabular-nums text-foreground">
                  {currentValue(observation, rainKeys[1])}
                </span>
              </span>
            )}
          </span>
          <span
            className={
              isRain
                ? "grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3 sm:gap-x-6 lg:gap-x-10"
                : "flex flex-wrap gap-x-3 gap-y-1"
            }
          >
            {widget.secondary.map((item) => (
              <span
                key={item.key}
                className={`flex flex-wrap gap-x-1 text-xs leading-5 ${isRain ? "justify-between lg:max-w-44" : ""}`}
              >
                <span>{item.label}</span>{" "}
                <span className="font-medium tabular-nums text-foreground">
                  {item.key.endsWith("wind_direction_deg")
                    ? direction(observation, item.key)
                    : currentValue(observation, item.key)}
                </span>
              </span>
            ))}
          </span>
        </span>
      </button>
      <div id={id} hidden={!open} className="col-span-full min-w-0 rounded-2xl border bg-card p-3">
        {open && (
          <>
            <h3 className="mb-2 font-semibold">{widget.title} history</h3>
            <SensorDetails observation={observation} timezone={timezone} keys={widget.keys} />
          </>
        )}
      </div>
    </>
  )
}

function additionalWidgets(observation: Observation): Widget[] {
  const handled = new Set([
    ...rainKeys,
    ...locations.flatMap((location) => location.keys),
    ...primaryWidgets.flatMap((widget) => widget.keys),
  ])
  const remaining = (observation.sensors ?? []).filter(
    (sensor) =>
      !handled.has(sensor.key) &&
      sensor.metric !== "pressure_relative_hpa" &&
      sensor.metric !== "pressure_absolute_hpa"
  )
  const streams = [...new Set(remaining.map((sensor) => sensor.stream))]
  return streams.map((stream) => {
    const sensors = remaining.filter((sensor) => sensor.stream === stream)
    const main = sensors.find((sensor) => sensor.metric === "air_temperature_c") ?? sensors[0]
    return {
      id: stream,
      title:
        main.channel == null
          ? main.family.replaceAll("_", " ")
          : `${main.family === "temp_humidity" ? "Temperature & humidity" : main.family.replaceAll("_", " ")} ${main.channel}`,
      icon:
        main.metric === "battery_state_code"
          ? Battery
          : main.metric === "air_temperature_c"
            ? Thermometer
            : Activity,
      color: "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300",
      keys: sensors.map((sensor) => sensor.key),
      main: main.key,
      secondary: sensors
        .filter((sensor) => sensor.key !== main.key)
        .map((sensor) => ({
          key: sensor.key,
          label: sensor.metric === "battery_state_code" ? "Battery state code" : sensor.label,
        })),
    }
  })
}

export function RightNow({
  observation,
  timezone,
}: {
  observation: Observation
  timezone: string
}) {
  const extra = additionalWidgets(observation)
  const [selected, setSelected] = useState<string>()
  const tile = (widget: Widget) => (
    <SensorWidget
      key={widget.id}
      widget={widget}
      observation={observation}
      timezone={timezone}
      open={selected === widget.id}
      onToggle={() => setSelected(selected === widget.id ? undefined : widget.id)}
    />
  )
  return (
    <section aria-labelledby="right-now-heading" className="space-y-4">
      <h2 id="right-now-heading" className="text-2xl font-semibold tracking-tight">
        Right now
      </h2>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <RadioTower
          aria-hidden
          className="size-4 shrink-0 text-emerald-600 dark:text-emerald-300"
        />{" "}
        Ranch station · Ecowitt
      </div>
      <p className="text-xs text-muted-foreground">{stationStatusLine(observation, timezone)}</p>
      {observation.error && (
        <p role="status" className="rounded-lg border border-destructive/30 p-3 text-sm">
          {observation.error}
        </p>
      )}
      <div className="grid grid-flow-row-dense grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {[...locations, ...primaryWidgets].map(tile)}
      </div>
      <section aria-label="Rainfall" className="grid grid-cols-1 gap-2">
        {tile(rainWidget)}
      </section>
      {extra.length > 0 && (
        <details className="group rounded-2xl border bg-card dark:bg-[#111318]">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
            More station sensors{" "}
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              {extra.length} {extra.length === 1 ? "group" : "groups"}{" "}
              <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
            </span>
          </summary>
          <div className="grid grid-flow-row-dense grid-cols-2 gap-2.5 px-2.5 pb-2.5 lg:grid-cols-4">
            {extra.map(tile)}
          </div>
        </details>
      )}
    </section>
  )
}
