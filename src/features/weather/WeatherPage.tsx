import { useEffect, useState } from "react"
import { useNavigate, useSearch } from "@tanstack/react-router"
import {
  CalendarDays,
  CloudSun,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudFog,
  CloudLightning,
  Sun,
  Moon,
  CloudMoon,
  RefreshCcw,
  Wind,
  Droplets,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { amount, dateTime, localTime, measurement, metrics, temperature } from "./format"
import type { Forecast, Observation, WeatherData, WeatherLayout, WeatherStatus } from "./types"
import { parseLayout } from "./types"
import { useWeather } from "./useWeather"

function ConditionIcon({ summary, night }: { summary: string | null; night: boolean }) {
  const description = summary?.toLowerCase() ?? ""
  const Icon = /thunder|storm/.test(description)
    ? CloudLightning
    : /snow|sleet|ice/.test(description)
      ? CloudSnow
      : /rain|drizzle|shower/.test(description)
        ? CloudRain
        : /fog|mist/.test(description)
          ? CloudFog
          : /partly|mostly sunny/.test(description)
            ? night
              ? CloudMoon
              : CloudSun
            : /cloud|overcast/.test(description)
              ? Cloud
              : /clear|sunny/.test(description)
                ? night
                  ? Moon
                  : Sun
                : Cloud
  return <Icon aria-hidden className="size-6 text-sky-700 dark:text-sky-300" />
}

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
    <Card className="overflow-hidden bg-gradient-to-br from-sky-100 via-card to-card dark:from-sky-950">
      <CardContent className="space-y-5 pt-2">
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
        <dl className="grid grid-cols-2 gap-x-3 gap-y-4 border-t pt-4 sm:grid-cols-4">
          {metrics.slice(3).map(({ key, label }) => (
            <div key={key}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-1 font-medium tabular-nums">{measurement(observation, key)}</dd>
            </div>
          ))}
        </dl>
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

function ForecastOutlook({ forecast, timezone }: { forecast: Forecast; timezone: string }) {
  return (
    <Card>
      <CardContent className="space-y-4 pt-1">
        <ForecastHeading forecast={forecast} timezone={timezone} />
        {!forecast.periods.length && (
          <p className="text-sm text-muted-foreground">No forecast periods available.</p>
        )}
        {forecast.periods.slice(0, 5).map((period) => (
          <div key={period.start} className="grid gap-1 border-t pt-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="flex items-center gap-2 font-medium">
                <ConditionIcon
                  summary={period.summary}
                  night={/night|tonight/i.test(period.name)}
                />
                {period.name}
              </p>
              <p className="text-lg font-semibold tabular-nums">
                {forecast.source === "Open-Meteo" && (
                  <span className="text-xs font-normal text-muted-foreground">High </span>
                )}
                {temperature(period.temperature_c)}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">{dateTime(period.start, timezone)}</p>
            {period.summary && <p className="text-sm">{period.summary}</p>}
            <p className="text-xs text-muted-foreground">
              Rain {amount(period.precipitation_probability_pct, "%")} · Wind{" "}
              {period.wind_speed ?? "—"}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function upcomingHours(forecast: Forecast) {
  const now = Date.now()
  return forecast.hourly.filter((period) =>
    period.end ? Date.parse(period.end) > now : Date.parse(period.start) >= now
  )
}

function HourlyStrip({ forecast, timezone }: { forecast: Forecast; timezone: string }) {
  const periods = upcomingHours(forecast).slice(0, 6)
  return (
    <Card>
      <CardContent className="space-y-3 pt-1">
        <ForecastHeading forecast={forecast} timezone={timezone} />
        {periods.length ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {periods.map((period) => (
              <div key={period.start} className="rounded-lg border bg-muted/30 p-2.5 text-center">
                <p className="text-xs text-muted-foreground">
                  {localTime(period.start, timezone, { hour: "numeric" })}
                </p>
                <div className="my-2 flex justify-center">
                  <ConditionIcon
                    summary={period.summary}
                    night={
                      /night|tonight/i.test(period.name) ||
                      /^(?:0[0-5]|2[1-3]):/.test(
                        new Intl.DateTimeFormat("en-GB", {
                          timeZone: timezone,
                          hour: "2-digit",
                          minute: "2-digit",
                          hourCycle: "h23",
                        }).format(new Date(period.start))
                      )
                    }
                  />
                </div>
                <p className="my-2 text-base font-semibold tabular-nums">
                  {temperature(period.temperature_c)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Rain {amount(period.precipitation_probability_pct, "%")}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No hourly forecasts available.</p>
        )}
      </CardContent>
    </Card>
  )
}

function Outlook({ data }: { data: WeatherData }) {
  return (
    <div className="space-y-6">
      <StationOutlook observation={data.observation} timezone={data.timezone} />
      <section aria-label="Next six hours" className="space-y-3">
        <h2 className="text-xl font-semibold">Next six hours</h2>
        {Object.values(data.forecasts).map((forecast) => (
          <HourlyStrip key={forecast.source} forecast={forecast} timezone={data.timezone} />
        ))}
      </section>
      <section aria-labelledby="outlook-heading" className="space-y-3">
        <h2 id="outlook-heading" className="text-xl font-semibold">
          Forecast outlook
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {Object.values(data.forecasts).map((forecast) => (
            <ForecastOutlook key={forecast.source} forecast={forecast} timezone={data.timezone} />
          ))}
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
