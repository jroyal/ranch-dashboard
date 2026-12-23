import { useState } from "react"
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
  ...location,
  keys: location.metrics.map((metric) => sensorKey(location.stream, metric)),
}))

function LocationTemperatures({
  observation,
  timezone,
}: {
  observation: Observation
  timezone: string
}) {
  const [selected, setSelected] = useState<(typeof locations)[number]>()
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {locations.map((location) => {
          const Icon = location.icon
          const open = selected === location
          return (
            <button
              key={location.stream}
              type="button"
              aria-expanded={open}
              aria-controls="location-history"
              onClick={() => setSelected(open ? undefined : location)}
              className={`min-w-0 cursor-pointer rounded-2xl p-3 text-left first:col-span-2 sm:first:col-span-1 sm:p-4 focus-visible:outline-2 aria-expanded:ring-2 ${location.color}`}
            >
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <Icon className="size-4" aria-hidden />
                {location.name}
                <ChevronDown aria-hidden className={`ml-auto size-4 ${open ? "rotate-180" : ""}`} />
              </span>
              <span className="my-2 block text-[clamp(1.375rem,7.5vw,2.75rem)] font-bold leading-tight tracking-tighter text-foreground tabular-nums sm:text-3xl xl:text-4xl">
                {currentValue(observation, sensorKey(location.stream, "air_temperature_c"))}
              </span>
              <span className="flex items-center gap-1 text-xs">
                <Droplet aria-hidden className="size-3" />
                {currentValue(
                  observation,
                  sensorKey(location.stream, "relative_humidity_pct")
                )}{" "}
                humidity
              </span>
            </button>
          )
        })}
      </div>
      <div id="location-history" hidden={!selected} className="rounded-2xl border bg-card p-3">
        {selected && (
          <>
            <h3 className="mb-2 font-semibold">{selected.name} history</h3>
            <SensorDetails observation={observation} timezone={timezone} keys={selected.keys} />
          </>
        )}
      </div>
    </div>
  )
}

const primaryWidgets: Widget[] = [
  {
    id: "wind",
    title: "Wind",
    icon: Wind,
    color: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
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
    title: "Outdoor humidity",
    icon: Droplet,
    color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300",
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
    color: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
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
  ["rain_24h_mm", "Last 24 hours"],
  ["rain_week_mm", "This week"],
  ["rain_month_mm", "This month"],
  ["rain_year_mm", "This year"],
]
const rainKeys = [
  ...rainfall.map(([metric]) => sensorKey(rain, metric)),
  sensorKey(rain, "rain_total_mm"),
]

function Rainfall({ observation, timezone }: { observation: Observation; timezone: string }) {
  const [open, setOpen] = useState(false)
  const keys = rainKeys.filter((key) => observation.sensors?.some((sensor) => sensor.key === key))
  return (
    <section
      aria-labelledby="rainfall-heading"
      className="rounded-2xl border border-border/70 bg-card p-4 dark:bg-[#151820]"
    >
      <div className="flex items-center gap-2">
        <CloudRain aria-hidden className="size-5 text-sky-600 dark:text-sky-300" />
        <h3 id="rainfall-heading" className="font-semibold">
          Rainfall
        </h3>
        <span className="ml-auto text-xs text-muted-foreground">Standalone gauge · WH40</span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4">
        {rainfall.map(([metric, label], index) => (
          <div
            key={metric}
            className={index < 2 ? "rounded-xl bg-sky-500/10 p-3" : "self-center px-2"}
          >
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd
              className={
                index < 2
                  ? "mt-1 text-lg font-bold tabular-nums sm:text-xl"
                  : "mt-1 font-semibold tabular-nums"
              }
            >
              {currentValue(observation, sensorKey(rain, metric))}
            </dd>
          </div>
        ))}
      </dl>
      {keys.length > 0 && (
        <details
          className="group mt-3 border-t"
          onToggle={(event) => setOpen(event.currentTarget.open)}
        >
          <summary className="flex cursor-pointer list-none items-center gap-1 pt-3 text-xs font-medium text-muted-foreground">
            <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
            Rainfall details
          </summary>
          {open && (
            <div className="mt-3">
              <SensorDetails observation={observation} timezone={timezone} keys={keys} />
            </div>
          )}
        </details>
      )}
    </section>
  )
}

function SensorWidget({
  widget,
  observation,
  timezone,
}: {
  widget: Widget
  observation: Observation
  timezone: string
}) {
  const [open, setOpen] = useState(false)
  const Icon = widget.icon
  const keys = widget.keys.filter((key) =>
    observation.sensors?.some((sensor) => sensor.key === key)
  )
  return (
    <details
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="group/widget min-w-0 rounded-2xl border border-border/70 bg-card open:col-span-full dark:bg-[#151820]"
    >
      <summary className="flex min-h-31 cursor-pointer list-none flex-col gap-2 rounded-2xl p-3 focus-visible:outline-2 focus-visible:outline-ring sm:p-4 [&::-webkit-details-marker]:hidden">
        <div className="flex items-start justify-between gap-1">
          <div className="min-w-0">
            <h3 className="text-xs font-medium text-muted-foreground">{widget.title}</h3>
            <p className="mt-0.5 text-base font-bold leading-tight tracking-tight tabular-nums sm:text-2xl">
              {currentValue(observation, widget.main)}
            </p>
          </div>
          <span
            className={`hidden size-8 shrink-0 place-items-center rounded-xl sm:grid ${widget.color}`}
          >
            <Icon className="size-5" aria-hidden />
          </span>
        </div>
        <div className="space-y-1">
          {widget.secondary.map((item) => (
            <p key={item.key} className="text-xs leading-snug text-muted-foreground">
              {item.label}{" "}
              {item.key.endsWith("wind_direction_deg")
                ? direction(observation, item.key)
                : currentValue(observation, item.key)}
            </p>
          ))}
        </div>
        <span className="mt-auto flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
          <ChevronDown aria-hidden className="size-3 group-open/widget:rotate-180" /> Details
        </span>
      </summary>
      {open && (
        <div className="border-t px-3 py-4 sm:px-4">
          <SensorDetails observation={observation} timezone={timezone} keys={keys} />
        </div>
      )}
    </details>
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
      <LocationTemperatures observation={observation} timezone={timezone} />
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {primaryWidgets.map((widget) => (
          <SensorWidget
            key={widget.id}
            widget={widget}
            observation={observation}
            timezone={timezone}
          />
        ))}
      </div>
      <Rainfall observation={observation} timezone={timezone} />
      {extra.length > 0 && (
        <details className="group rounded-2xl border bg-card dark:bg-[#111318]">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
            More station sensors{" "}
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              {extra.length} {extra.length === 1 ? "group" : "groups"}{" "}
              <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
            </span>
          </summary>
          <div className="grid grid-cols-2 gap-2.5 px-2.5 pb-2.5 lg:grid-cols-4">
            {extra.map((widget) => (
              <SensorWidget
                key={widget.id}
                widget={widget}
                observation={observation}
                timezone={timezone}
              />
            ))}
          </div>
        </details>
      )}
    </section>
  )
}
