import { expect, it } from "vitest"
import { render, screen, cleanup } from "@testing-library/react"
import { afterEach } from "vitest"
import { buildWeeklyDays, WeeklyOutlook } from "./WeeklyOutlook"
import type { Forecast, ForecastPeriod } from "./types"

afterEach(cleanup)

function period(start: string, temperature_c: number | null, is_daytime: boolean): ForecastPeriod {
  return {
    start,
    end: null,
    name: "Forecast",
    temperature_c,
    is_daytime,
    precipitation_probability_pct: 20,
    wind_speed: null,
    summary: "Sunny",
  }
}

function forecast(source: Forecast["source"], periods: ForecastPeriod[]): Forecast {
  return {
    source,
    periods,
    hourly: [],
    status: "ok",
    fetched_at: null,
    error: null,
    attribution_url: "",
  }
}

it("groups NWS day and night by ranch-local dates and preserves missing bounds", () => {
  const days = buildWeeklyDays(
    forecast("NWS", [
      period("2026-12-22T18:00:00Z", 20, true),
      period("2026-12-23T00:00:00Z", 10, false),
      period("2026-12-23T18:00:00Z", 25, true),
    ]),
    "America/Chicago"
  )
  expect(days).toMatchObject([
    { low: 50, high: 68 },
    { low: null, high: 77 },
  ])
})

it("uses the explicit daily Open-Meteo minimum and reports the weekly extremes", () => {
  const provider = forecast("Open-Meteo", [
    { ...period("2026-12-22T06:00:00Z", 20, true), temperature_min_c: 10 },
    { ...period("2026-12-23T06:00:00Z", 25, true), temperature_min_c: 5 },
  ])
  render(<WeeklyOutlook forecast={provider} timezone="America/Chicago" />)
  expect(screen.getAllByRole("img", { name: /^Moon phase:/ })).toHaveLength(2)
  expect(screen.getByText("Highs reaching 77°F, with a low of 41°F.")).toBeTruthy()
  expect(
    screen.getByRole("img", { name: "Low 41 degrees Fahrenheit, high 77 degrees Fahrenheit" })
  ).toBeTruthy()
})

it("does not estimate daily minima from hourly forecasts", () => {
  const provider = forecast("Open-Meteo", [period("2026-12-22T06:00:00Z", 20, true)])
  provider.hourly = [period("2026-12-22T12:00:00Z", 0, false)]
  expect(buildWeeklyDays(provider, "America/Chicago")[0]?.low).toBeNull()
})
