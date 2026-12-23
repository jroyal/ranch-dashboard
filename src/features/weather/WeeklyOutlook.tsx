import { MoonIcon } from "./MoonPhaseSection"
import type { Forecast, ForecastPeriod } from "./types"
import { WeatherIcon } from "./WeatherIcon"

function localDate(value: string, timezone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value))
}

function nightPeriod(period: ForecastPeriod, timezone: string) {
  if (period.is_daytime != null) return !period.is_daytime
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date(period.start))
  )
  return /tonight|night/i.test(period.name) || hour < 6 || hour >= 18
}

function fahrenheit(value: number) {
  return Math.round((value * 9) / 5 + 32)
}

export interface WeeklyDay {
  date: string
  start: string
  low: number | null
  high: number | null
  rain: number | null
  summary: string | null
  night: boolean
}

function finite(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value)
}

export function buildWeeklyDays(forecast: Forecast, timezone: string): WeeklyDay[] {
  const groups = new Map<string, WeeklyDay>()
  for (const period of forecast.periods) {
    if (!Number.isFinite(Date.parse(period.start))) continue
    const date = localDate(period.start, timezone)
    const night = forecast.source === "NWS" && nightPeriod(period, timezone)
    const day = groups.get(date) ?? {
      date,
      start: period.start,
      low: null,
      high: null,
      rain: null,
      summary: null,
      night,
    }
    if (finite(period.temperature_c)) {
      const temp = fahrenheit(period.temperature_c)
      if (night) day.low = day.low == null ? temp : Math.min(day.low, temp)
      else day.high = day.high == null ? temp : Math.max(day.high, temp)
    }
    if (forecast.source === "Open-Meteo") {
      if (finite(period.temperature_min_c)) day.low = fahrenheit(period.temperature_min_c)
    }
    if (finite(period.precipitation_probability_pct)) {
      day.rain = Math.max(day.rain ?? 0, period.precipitation_probability_pct)
    }
    if (!day.summary || !night) {
      day.summary = period.summary
      day.night = night
    }
    groups.set(date, day)
  }
  return [...groups.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8)
}

function Range({ day, min, max }: { day: WeeklyDay; min: number; max: number }) {
  const { low, high } = day
  if (low == null && high == null)
    return <span className="text-xs text-muted-foreground">Unavailable</span>
  // Reserve space for the labels at both ends of the shared temperature scale.
  const inset = (distance: number) => `calc((100% - 4.5rem) * ${distance / (max - min)})`
  const start = Math.min(low ?? high!, high ?? low!)
  const end = Math.max(low ?? high!, high ?? low!)
  const single = low == null || high == null || low === high
  const warm = (high ?? low!) >= 82
  return (
    <div
      className="relative h-9 min-w-0"
      role="img"
      aria-label={`Low ${low == null ? "unavailable" : low + " degrees Fahrenheit"}, high ${high == null ? "unavailable" : high + " degrees Fahrenheit"}`}
    >
      <div
        className={`absolute flex h-full items-center rounded-xl px-2 text-sm font-semibold tabular-nums text-[#241a11] ${single ? "justify-center" : "justify-between"} ${warm ? "bg-[#ffa36f]" : "bg-[#ffe08a]"}`}
        style={{ left: inset(start - min), right: inset(max - end) }}
      >
        {single ? (
          <span>
            {low == null ? "High " : high == null ? "Low " : ""}
            {start}°
          </span>
        ) : (
          <>
            <span>{start}°</span>
            <span>{end}°</span>
          </>
        )}
      </div>
    </div>
  )
}

export function WeeklyOutlook({ forecast, timezone }: { forecast: Forecast; timezone: string }) {
  const days = buildWeeklyDays(forecast, timezone)
  const lows = days.map((day) => day.low).filter(finite)
  const highs = days.map((day) => day.high).filter(finite)
  const all = [...lows, ...highs]
  const minimum = Math.min(...all)
  const maximum = Math.max(...all)
  const min = all.length ? minimum - 3 : 0
  const max = all.length ? maximum + 3 : 1
  if (!days.length) return null

  return (
    <section className="min-w-0 space-y-3" aria-label={`${forecast.source} weekly forecast`}>
      <header>
        <h3 className="text-2xl font-semibold tracking-tight">This week</h3>
        <p className="text-sm text-muted-foreground">
          {highs.length ? `Highs reaching ${Math.max(...highs)}°F` : "Highs unavailable"}
          {lows.length ? `, with a low of ${Math.min(...lows)}°F.` : ". Lows unavailable."}
        </p>
      </header>
      <ul className="space-y-1.5">
        {days.map((day) => (
          <li
            key={day.date}
            className="grid grid-cols-[2rem_3.5rem_2.65rem_minmax(0,1fr)] items-center gap-1 sm:grid-cols-[2.75rem_4.25rem_3rem_minmax(0,1fr)] sm:gap-2"
          >
            <div className="text-center font-mono leading-tight">
              <div className="text-[10px] font-semibold uppercase tracking-wide">
                {new Intl.DateTimeFormat(undefined, {
                  timeZone: timezone,
                  weekday: "short",
                }).format(new Date(day.start))}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {new Intl.DateTimeFormat(undefined, { timeZone: timezone, day: "numeric" }).format(
                  new Date(day.start)
                )}
              </div>
            </div>
            <span
              className="flex items-center gap-1"
              title={day.summary ?? "Conditions unavailable"}
            >
              <WeatherIcon summary={day.summary} night={day.night} className="size-8 sm:size-9" />
              <MoonIcon date={new Date(day.start)} className="size-5 sm:size-6" />
            </span>
            <div
              className="text-xs font-semibold text-cyan-700 dark:text-cyan-300"
              role="img"
              aria-label={
                day.rain == null
                  ? "Precipitation probability unavailable"
                  : `${day.rain}% chance of precipitation`
              }
            >
              {day.rain != null && day.rain > 0 && (
                <>
                  {day.rain}%
                  <div className="h-1 rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-cyan-500"
                      style={{ width: `${day.rain}%` }}
                    />
                  </div>
                </>
              )}
            </div>
            <Range day={day} min={min} max={max} />
          </li>
        ))}
      </ul>
      {days.some((day) => day.low == null || day.high == null) && (
        <p className="text-xs text-muted-foreground">
          Some forecast days have only a high or low available.
        </p>
      )}
    </section>
  )
}
