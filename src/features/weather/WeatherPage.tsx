import { preference, savePreference } from "@/lib/preferences"
import { getRouteApi } from "@tanstack/react-router"
import { PageHeader, Refresh } from "@/components/dashboard"
import { useState } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { amount, dateTime, localTime, temperature } from "./format"
import type { Forecast, WeatherData } from "./types"
import { useWeather } from "./useWeather"

import { WeeklyOutlook } from "./WeeklyOutlook"
import { WeatherIcon } from "./WeatherIcon"
import { RightNow } from "./RightNow"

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
        <h3 id="hourly-heading" className="text-lg font-semibold tracking-tight">
          Next 24 hours
        </h3>
      </div>
      {periods.length ? (
        <div
          tabIndex={0}
          aria-label="Hourly forecast, scroll for more"
          className="@container overflow-x-auto pb-1 focus-visible:outline-2 focus-visible:outline-ring"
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
                      <div className="absolute inset-y-1 left-1/2 w-px bg-border" />
                      <span className="absolute top-[128px] left-1/2 -translate-x-1/2 bg-background px-1 text-xs text-muted-foreground">
                        {localTime(period.start, timezone, { weekday: "short" })}
                      </span>
                    </div>
                  )}
                  <div
                    className="w-11 shrink-0 text-center @[1000px]:w-[calc((100cqw-9rem)/24)]"
                    aria-label={`${dateTime(period.start, timezone)}, ${temperature(value)}, ${period.summary ?? "Unknown condition"}, rain ${amount(period.precipitation_probability_pct, "%")}`}
                  >
                    <div className="flex h-[125px] items-end justify-center">
                      {value == null ? (
                        <div className="text-xs text-muted-foreground">—</div>
                      ) : (
                        <div
                          className="w-full pt-1.5 text-[15px] leading-none font-semibold text-zinc-900 tabular-nums"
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
                        className="size-9"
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

type Source = keyof WeatherData["forecasts"]
interface Options {
  source?: Source
  onSource?: (next: Source) => void
}

function Outlook({ data, source: requested, onSource }: { data: WeatherData } & Options) {
  const [saved, setSaved] = useState(() => preference("ranch-weather-source"))
  const source =
    requested ??
    (saved === "nws" || saved === "open_meteo"
      ? saved
      : data.forecasts.open_meteo.status === "unavailable" &&
          data.forecasts.nws.status !== "unavailable"
        ? "nws"
        : "open_meteo")
  const forecast = data.forecasts[source]
  return (
    <div className="space-y-6">
      <RightNow observation={data.observation} timezone={data.timezone} />
      <section aria-label="Forecast" className="min-w-0 space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Forecast</h2>
          <div
            role="group"
            aria-label="Forecast source"
            className="grid grid-cols-2 rounded-xl bg-muted p-1"
          >
            {(["open_meteo", "nws"] as const).map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={source === key}
                title={
                  data.forecasts[key].fetched_at
                    ? "Updated " + dateTime(data.forecasts[key].fetched_at, data.timezone)
                    : undefined
                }
                className="min-h-9 min-w-16 cursor-pointer rounded-lg px-1.5 text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground focus-visible:outline-2 sm:min-w-24"
                onClick={() => {
                  setSaved(key)
                  savePreference("ranch-weather-source", key)
                  onSource?.(key)
                }}
              >
                {data.forecasts[key].source}
              </button>
            ))}
          </div>
        </header>
        {forecast.status !== "ok" && (
          <p role="status" className="text-sm text-amber-800 dark:text-amber-300">
            {forecast.status === "stale" ? "Forecast out of date. " : ""}
            {forecast.error ??
              (forecast.status === "stale"
                ? "Showing the last forecast."
                : "Forecast unavailable.")}
          </p>
        )}
        {forecast.hourly.length > 0 && <HourlyStrip forecast={forecast} timezone={data.timezone} />}
        <WeeklyOutlook forecast={forecast} timezone={data.timezone} />
        <a
          className="inline-block text-xs text-muted-foreground underline underline-offset-4"
          href={forecast.attribution_url}
        >
          {forecast.source}
        </a>
      </section>
    </div>
  )
}

export function WeatherContent(props: Options) {
  const query = useWeather()
  return (
    <div className="space-y-6">
      <PageHeader title="Weather">
        <Refresh
          label="Refresh weather"
          busy={query.isFetching}
          action={() => void query.refetch()}
        />
      </PageHeader>
      {query.isError && (
        <p role="alert" className="text-sm text-destructive">
          {query.data
            ? "Weather refresh failed. Showing the last available data."
            : "Weather data could not be loaded. Try refreshing."}
        </p>
      )}
      {query.isPending && (
        <div role="status" className="space-y-3">
          <span className="sr-only">Loading weather data</span>
          <Skeleton className="h-8 w-32" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl sm:h-32" />
            ))}
          </div>
          <Skeleton className="h-40 rounded-2xl lg:h-28" />
          <Skeleton className="h-60 rounded-2xl" />
        </div>
      )}
      {query.data && <Outlook data={query.data} {...props} />}
    </div>
  )
}

const weatherRoute = getRouteApi("/weather")
export default function WeatherPage() {
  const { source } = weatherRoute.useSearch()
  const navigate = weatherRoute.useNavigate()
  return (
    <WeatherContent
      source={source}
      onSource={(next) => void navigate({ search: { source: next }, resetScroll: false })}
    />
  )
}
