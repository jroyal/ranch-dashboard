import { useEffect, useState } from "react"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { CalendarDays, CloudSun, RefreshCcw, Wind, Droplets } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { amount, dateTime, localTime, measurement, metrics, temperature } from "./format"
import type { Forecast, Observation, WeatherData, WeatherLayout, WeatherStatus } from "./types"
import { parseLayout } from "./types"
import { useWeather } from "./useWeather"

import { WeeklyOutlook } from "./WeeklyOutlook"
import { WeatherIcon } from "./WeatherIcon"

function Status({ status }: { status: WeatherStatus }) {
  return (
    <Badge variant={status === "ok" ? "secondary" : "destructive"}>
      {status === "ok"
        ? "Available"
        : status === "stale"
          ? "Stale data"
          : status === "missing"
            ? "No observations"
            : "Unavailable"}
    </Badge>
  )
}

function StationHeading({ observation, timezone }: { observation: Observation; timezone: string }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">Ranch station</h2>
        <Status status={observation.status} />
      </div>
      <p className="text-xs text-muted-foreground">
        Ecowitt · {observation.timestamp_basis === "source" ? "Observed" : "Sample time"}{" "}
        {dateTime(observation.observed_at, timezone)}
      </p>
      {observation.received_at && (
        <p className="text-xs text-muted-foreground">
          Received {dateTime(observation.received_at, timezone)}
        </p>
      )}
      {observation.error && (
        <p role="status" className="text-sm">
          {observation.error}
        </p>
      )}
    </div>
  )
}

function StationOutlook({ observation, timezone }: { observation: Observation; timezone: string }) {
  const temp = observation.measurements.air_temperature_c?.value
  return (
    <Card className="overflow-hidden bg-gradient-to-br from-sky-100 via-card to-card dark:from-[#102b37] dark:via-[#142126] dark:to-[#0e1519]">
      <CardContent className="space-y-3 pt-1">
        <StationHeading observation={observation} timezone={timezone} />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Outdoor temperature</p>
            <p className="text-5xl font-semibold tracking-tighter tabular-nums sm:text-6xl">
              {temperature(temp)}
            </p>
          </div>
          <div className="space-y-3 text-sm">
            <p className="flex items-center gap-2">
              <Droplets aria-hidden className="size-4" /> Humidity{" "}
              {measurement(observation, "relative_humidity_pct")}
            </p>
            <p className="flex items-center gap-2">
              <Wind aria-hidden className="size-4" /> Wind{" "}
              {measurement(observation, "wind_speed_mps")}
            </p>
          </div>
        </div>
        <details className="border-t pt-2">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
            Station details
          </summary>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-4">
            {metrics.slice(3).map(({ key, label }) => (
              <div key={key}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 font-medium tabular-nums">{measurement(observation, key)}</dd>
              </div>
            ))}
          </dl>
        </details>
      </CardContent>
    </Card>
  )
}

function ForecastHeading({ forecast, timezone }: { forecast: Forecast; timezone: string }) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">
          <a
            href={forecast.attribution_url}
            className="underline decoration-muted-foreground/50 underline-offset-4"
          >
            {forecast.source}
          </a>
        </h3>
        <Status status={forecast.status} />
      </div>
      <p className="text-xs text-muted-foreground">
        Fetched {dateTime(forecast.fetched_at, timezone)}
      </p>
      {forecast.error && (
        <p role="status" className="text-sm text-muted-foreground">
          {forecast.error}
        </p>
      )}
    </div>
  )
}

function upcomingHours(forecast: Forecast) {
  const now = Date.now()
  return forecast.hourly.filter((period) =>
    period.end ? Date.parse(period.end) > now : Date.parse(period.start) >= now
  )
}

function HourlyStrip({ forecast, timezone }: { forecast: Forecast; timezone: string }) {
  const periods = upcomingHours(forecast).slice(0, 24)
  const values = periods.flatMap((period) =>
    period.temperature_c == null ? [] : [period.temperature_c]
  )
  const min = values.length ? Math.min(...values) : 0
  const max = values.length ? Math.max(...values) : 0
  const range = Math.max(max - min, 1)
  const dayKey = (value: string) => localTime(value, timezone, { month: "numeric", day: "numeric" })
  const hours = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    hourCycle: "h23",
  })
  return (
    <section aria-labelledby="hourly-heading" className="min-w-0 space-y-3">
      <div>
        <h2 id="hourly-heading" className="text-2xl font-semibold tracking-tight">
          Next 24 hours
        </h2>
        <p className="text-sm text-muted-foreground">Hourly temperature · °F</p>
      </div>
      {periods.length ? (
        <div
          tabIndex={0}
          aria-label="Hourly forecast, scroll for more"
          className="overflow-x-auto rounded-lg pb-3 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <div className="flex w-max items-end gap-1 pr-3">
            {periods.map((period, index) => {
              const value = period.temperature_c
              const fahrenheit = value == null ? null : (value * 9) / 5 + 32
              const height = value == null ? 0 : 40 + (60 * (value - min)) / range
              const color =
                fahrenheit == null
                  ? "#6b7280"
                  : fahrenheit < 32
                    ? "#a9c9fa"
                    : fahrenheit < 60
                      ? "#43e2ce"
                      : fahrenheit < 80
                        ? "#ffe18a"
                        : "#ffa77e"
              const dayChanged =
                index > 0 && dayKey(period.start) !== dayKey(periods[index - 1].start)
              const hour = Number(hours.format(new Date(period.start)))
              return (
                <div key={period.start} className="flex items-end gap-1">
                  {dayChanged && (
                    <div
                      className="relative self-stretch w-8 shrink-0"
                      aria-label={localTime(period.start, timezone, { weekday: "long" })}
                    >
                      <div className="absolute inset-y-1 left-1/2 w-px bg-fuchsia-500/70" />
                      <span className="absolute top-[128px] left-1/2 -translate-x-1/2 rounded border border-fuchsia-400 bg-background px-1 text-[10px] text-fuchsia-700 dark:text-fuchsia-300">
                        {localTime(period.start, timezone, { weekday: "short" })}
                      </span>
                    </div>
                  )}
                  <div
                    className="w-11 shrink-0 text-center sm:w-12"
                    aria-label={`${dateTime(period.start, timezone)}, ${temperature(value)}, ${period.summary ?? "Unknown condition"}, rain ${amount(period.precipitation_probability_pct, "%")}`}
                  >
                    <div className="flex h-[125px] items-end justify-center">
                      {value == null ? (
                        <div className="text-xs text-muted-foreground">—</div>
                      ) : (
                        <div
                          className="w-full rounded-t-[10px] pt-1.5 text-[15px] leading-none font-semibold text-zinc-900 tabular-nums"
                          style={{ height: `${height}%`, backgroundColor: color }}
                        >
                          {Math.round((value * 9) / 5 + 32)}°
                        </div>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs font-medium">
                      {localTime(period.start, timezone, { hour: "numeric" })}
                    </p>
                    <div className="mt-2 flex justify-center">
                      <WeatherIcon
                        summary={period.summary}
                        night={
                          period.is_daytime == null ? hour < 6 || hour >= 20 : !period.is_daytime
                        }
                        className="size-10"
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-sky-700 dark:text-cyan-300 tabular-nums">
                      {amount(period.precipitation_probability_pct, "%")}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No hourly forecasts available.</p>
      )}
    </section>
  )
}

function Outlook({ data }: { data: WeatherData }) {
  const [source, setSource] = useState<keyof WeatherData["forecasts"]>(() => {
    const saved = localStorage.getItem("ranch-weather-source")
    if (saved === "nws" || saved === "open_meteo") return saved
    return data.forecasts.open_meteo.status === "unavailable" &&
      data.forecasts.nws.status !== "unavailable"
      ? "nws"
      : "open_meteo"
  })
  const forecast = data.forecasts[source]
  function selectSource(next: keyof WeatherData["forecasts"]) {
    setSource(next)
    localStorage.setItem("ranch-weather-source", next)
  }
  return (
    <div className="space-y-6">
      <StationOutlook observation={data.observation} timezone={data.timezone} />
      <section
        aria-label="Forecast"
        className="-mx-4 min-w-0 space-y-8 bg-card px-5 py-5 sm:mx-0 sm:rounded-2xl sm:border sm:px-6 dark:bg-black"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold tracking-tight">{forecast.source} forecast</h2>
            <Status status={forecast.status} />
          </div>
          <div role="group" aria-label="Forecast source" className="flex flex-wrap gap-2">
            {(["open_meteo", "nws"] as const).map((key) => (
              <Button
                key={key}
                aria-pressed={source === key}
                variant="outline"
                className={
                  source === key
                    ? "rounded-full border-amber-500 bg-amber-100 text-amber-950 dark:border-amber-300 dark:bg-amber-300/10 dark:text-amber-200"
                    : "rounded-full"
                }
                onClick={() => selectSource(key)}
              >
                {data.forecasts[key].source}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Forecast fetched {dateTime(forecast.fetched_at, data.timezone)}
          </p>
          {forecast.error && (
            <p role="status" className="text-sm text-muted-foreground">
              {forecast.error}
            </p>
          )}
        </div>
        <HourlyStrip forecast={forecast} timezone={data.timezone} />
        <WeeklyOutlook forecast={forecast} timezone={data.timezone} />
        <div className="flex justify-center">
          <a
            className="rounded-full border border-amber-500 px-4 py-2 text-sm text-amber-800 dark:border-amber-200 dark:text-amber-200"
            href={forecast.attribution_url}
          >
            Source: {forecast.source}
          </a>
        </div>
      </section>
    </div>
  )
}

function ForecastTable({
  forecast,
  timezone,
  hourly,
}: {
  forecast: Forecast
  timezone: string
  hourly: boolean
}) {
  const periods = hourly ? upcomingHours(forecast).slice(0, 24) : forecast.periods
  return (
    <Card>
      <CardContent className="space-y-4 pt-1">
        <ForecastHeading forecast={forecast} timezone={timezone} />
        {periods.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">
                {forecast.source} {hourly ? "hourly" : "daily"} forecast
              </caption>
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th scope="col" className="py-2 pr-2">
                    Period
                  </th>
                  <th scope="col" className="px-2 py-2">
                    {hourly || forecast.source === "NWS" ? "Temp" : "High"}
                  </th>
                  <th scope="col" className="px-2 py-2">
                    Rain
                  </th>
                  <th scope="col" className="py-2 pl-2">
                    Wind
                  </th>
                </tr>
              </thead>
              <tbody>
                {periods.map((period) => (
                  <tr key={period.start} className="border-b last:border-0">
                    <th scope="row" className="py-2 pr-2 font-medium">
                      {period.name}
                      <span className="block font-normal text-muted-foreground">
                        {localTime(period.start, timezone, { weekday: "short", hour: "numeric" })}
                      </span>
                    </th>
                    <td className="px-2 py-2 whitespace-nowrap tabular-nums">
                      {temperature(period.temperature_c)}
                    </td>
                    <td className="px-2 py-2 tabular-nums">
                      {amount(period.precipitation_probability_pct, "%")}
                    </td>
                    <td className="py-2 pl-2">{period.wind_speed ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No forecast periods available.</p>
        )}
      </CardContent>
    </Card>
  )
}

function HourlyComparison({ data }: { data: WeatherData }) {
  const { nws, open_meteo } = data.forecasts
  const sources = [nws, open_meteo]
  const bySource = sources.map(
    (forecast) =>
      new Map(upcomingHours(forecast).map((period) => [Date.parse(period.start), period]))
  )
  const timestamps = [...new Set(bySource.flatMap((source) => [...source.keys()]))]
    .sort((a, b) => a - b)
    .slice(0, 24)
  return (
    <Card>
      <CardContent className="space-y-4 pt-1">
        <div className="grid gap-4 sm:grid-cols-2">
          {sources.map((forecast) => (
            <ForecastHeading key={forecast.source} forecast={forecast} timezone={data.timezone} />
          ))}
        </div>
        {timestamps.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="sr-only">Hourly forecast comparison</caption>
              <thead>
                <tr className="border-b">
                  <th scope="col" className="py-2 pr-2">
                    Ranch time
                  </th>
                  {sources.map((forecast) => (
                    <th key={forecast.source} scope="col" className="border-l px-2 py-2">
                      {forecast.source}
                      <span className="block font-normal text-muted-foreground">
                        Temp · Rain · Wind
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {timestamps.map((timestamp) => (
                  <tr key={timestamp} className="border-b last:border-0">
                    <th scope="row" className="py-2 pr-2 font-medium">
                      {localTime(new Date(timestamp).toISOString(), data.timezone, {
                        weekday: "short",
                        hour: "numeric",
                      })}
                    </th>
                    {bySource.map((source, index) => {
                      const period = source.get(timestamp)
                      return (
                        <td
                          key={sources[index].source}
                          className="border-l px-2 py-2 align-top tabular-nums"
                        >
                          {period ? (
                            <>
                              <div className="flex flex-wrap gap-x-2">
                                <span className="font-semibold">
                                  {temperature(period.temperature_c)}
                                </span>
                                <span className="text-sky-700 dark:text-sky-300">
                                  {amount(period.precipitation_probability_pct, "%")}
                                </span>
                              </div>
                              <p className="mt-1 text-muted-foreground">
                                {period.wind_speed ?? "—"}
                              </p>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No hourly forecast periods available.</p>
        )}
      </CardContent>
    </Card>
  )
}

function Planner({ data }: { data: WeatherData }) {
  const [hourly, setHourly] = useState(true)
  return (
    <div className="space-y-6">
      <section aria-labelledby="planner-heading" className="space-y-3">
        <h2 id="planner-heading" className="text-xl font-semibold">
          Forecast comparison
        </h2>
        <p className="text-sm text-muted-foreground">
          Check temperature, precipitation probability and wind from each provider for planning.
        </p>
        <div className="flex gap-2" role="group" aria-label="Forecast period">
          <Button
            variant={hourly ? "default" : "outline"}
            aria-pressed={hourly}
            onClick={() => setHourly(true)}
          >
            Next 24 hours
          </Button>
          <Button
            variant={!hourly ? "default" : "outline"}
            aria-pressed={!hourly}
            onClick={() => setHourly(false)}
          >
            Daily outlook
          </Button>
        </div>
        {hourly ? (
          <HourlyComparison data={data} />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {Object.values(data.forecasts).map((forecast) => (
              <ForecastTable
                key={forecast.source}
                forecast={forecast}
                timezone={data.timezone}
                hourly={false}
              />
            ))}
          </div>
        )}
      </section>
      <Card>
        <CardHeader>
          <StationHeading observation={data.observation} timezone={data.timezone} />
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {metrics.map(({ key, label }) => (
              <div key={key} className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 font-medium tabular-nums">
                  {measurement(data.observation, key)}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}

export function WeatherContent({
  layout,
  setLayout,
}: {
  layout: WeatherLayout
  setLayout: (layout: WeatherLayout) => void
}) {
  const query = useWeather()
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Weather</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ranch observations and independent forecasts.
          </p>
        </div>
        <Button variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>
          <RefreshCcw className={query.isFetching ? "motion-safe:animate-spin" : ""} aria-hidden />
          {query.isFetching ? "Refreshing" : "Refresh"}
        </Button>
      </header>
      <div
        role="group"
        aria-label="Weather layout"
        className="inline-flex max-w-full gap-1 rounded-xl border bg-muted p-1"
      >
        <Button
          aria-pressed={layout === "outlook"}
          variant={layout === "outlook" ? "default" : "ghost"}
          className={
            layout === "outlook"
              ? "bg-sky-800 text-white hover:bg-sky-700 dark:bg-sky-200 dark:text-sky-950"
              : ""
          }
          size="lg"
          onClick={() => setLayout("outlook")}
        >
          <CloudSun aria-hidden /> Outlook
        </Button>
        <Button
          aria-pressed={layout === "planner"}
          variant={layout === "planner" ? "default" : "ghost"}
          className={
            layout === "planner"
              ? "bg-sky-800 text-white hover:bg-sky-700 dark:bg-sky-200 dark:text-sky-950"
              : ""
          }
          size="lg"
          onClick={() => setLayout("planner")}
        >
          <CalendarDays aria-hidden /> Planner
        </Button>
      </div>
      {query.isError && (
        <p role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm">
          {query.data
            ? "Weather refresh failed. Showing the last available data."
            : "Weather data could not be loaded. Try refreshing."}
        </p>
      )}
      {query.isPending && (
        <div role="status">
          <p className="sr-only">Loading weather data</p>
          <Skeleton className="h-64 w-full" />
        </div>
      )}
      {query.data &&
        (layout === "outlook" ? <Outlook data={query.data} /> : <Planner data={query.data} />)}
    </div>
  )
}

export default function WeatherPage() {
  const search = useSearch({ from: "/weather" })
  const navigate = useNavigate({ from: "/weather" })
  const layout =
    search.layout ?? parseLayout(localStorage.getItem("ranch-weather-layout")) ?? "outlook"
  useEffect(() => {
    localStorage.setItem("ranch-weather-layout", layout)
    if (!search.layout) void navigate({ search: { layout }, replace: true })
  }, [layout, search.layout, navigate])

  return (
    <WeatherContent
      layout={layout}
      setLayout={(next) => void navigate({ search: { layout: next } })}
    />
  )
}
