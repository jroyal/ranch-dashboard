import { useState } from "react"
import { RefreshCcw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { amount, dateTime, localTime, temperature } from "./format"
import type { Forecast, WeatherData, WeatherStatus } from "./types"
import { useWeather } from "./useWeather"

import { WeeklyOutlook } from "./WeeklyOutlook"
import { WeatherIcon } from "./WeatherIcon"
import { RightNow } from "./RightNow"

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
      <RightNow observation={data.observation} timezone={data.timezone} />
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

export default function WeatherPage() {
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
      {query.data && <Outlook data={query.data} />}
    </div>
  )
}
