import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { WeatherContent } from "./WeatherPage"
import type { Forecast, WeatherData } from "./types"
import { parseLayout } from "./types"

const period = {
  start: "2099-12-22T12:00:00Z",
  end: "2099-12-22T13:00:00Z",
  name: "Today",
  temperature_c: 20,
  precipitation_probability_pct: 0,
  wind_speed: "7 mph",
  summary: "Clear",
}
function forecast(source: Forecast["source"]): Forecast {
  return {
    source,
    status: "ok",
    attribution_url: "https://example.com",
    fetched_at: "2099-12-22T12:00:00Z",
    error: null,
    periods: [period],
    hourly: [period],
  }
}

const data: WeatherData = {
  timezone: "America/Chicago",
  observation: {
    source: "Ecowitt",
    status: "ok",
    observed_at: "2099-12-22T12:00:00Z",
    received_at: null,
    timestamp_basis: "source",
    age_seconds: 30,
    error: null,
    measurements: {
      air_temperature_c: { value: 16, unit: "C" },
      rain_day_mm: { value: 0, unit: "mm" },
    },
    history: [],
  },
  forecasts: { nws: forecast("NWS"), open_meteo: forecast("Open-Meteo") },
}

const fetchMock = vi.fn<typeof fetch>()
let client: QueryClient
beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0, gcTime: Infinity } } })
  fetchMock.mockReset()
  localStorage.removeItem("ranch-weather-source")
  vi.stubGlobal("fetch", fetchMock)
})
afterEach(() => {
  cleanup()
  client.clear()
  vi.unstubAllGlobals()
})

function renderWeather(layout: "outlook" | "planner") {
  const setLayout = vi.fn()
  render(
    <QueryClientProvider client={client}>
      <WeatherContent layout={layout} setLayout={setLayout} />
    </QueryClientProvider>
  )
  return setLayout
}

it("renders the station and both independent hourly and daily outlooks", async () => {
  fetchMock.mockResolvedValue(Response.json(data))
  const setLayout = renderWeather("outlook")
  await screen.findByText("60.8 °F")
  expect(screen.getByText("0 mm")).toBeTruthy()
  expect(screen.getByRole("link", { name: "Source: Open-Meteo" })).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: "NWS" }))
  expect(screen.getByRole("link", { name: "Source: NWS" })).toBeTruthy()
  expect(localStorage.getItem("ranch-weather-source")).toBe("nws")
  fireEvent.click(screen.getByRole("button", { name: "Planner" }))
  expect(setLayout).toHaveBeenCalledWith("planner")
})
it("compares the same hourly timestamps and switches to daily outlook", async () => {
  fetchMock.mockResolvedValue(Response.json(data))
  renderWeather("planner")
  await screen.findByRole("table", { name: "Hourly forecast comparison" })
  fireEvent.click(screen.getByRole("button", { name: "Daily outlook" }))
  expect(screen.getByRole("table", { name: "NWS daily forecast" })).toBeTruthy()
  expect(screen.getByRole("table", { name: "Open-Meteo daily forecast" })).toBeTruthy()
})
it("keeps station observations visible with an unavailable provider", async () => {
  fetchMock.mockResolvedValue(
    Response.json({
      ...data,
      forecasts: {
        ...data.forecasts,
        nws: {
          ...data.forecasts.nws,
          status: "unavailable",
          error: "Provider unavailable",
          periods: [],
          hourly: [],
        },
      },
    })
  )
  renderWeather("outlook")
  await screen.findByText("60.8 °F")
  fireEvent.click(screen.getByRole("button", { name: "NWS" }))
  expect(screen.getByText("Provider unavailable")).toBeTruthy()
})
it("reports a failed weather API refresh", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json(data))
    .mockResolvedValue(new Response(null, { status: 503 }))
  renderWeather("outlook")
  await screen.findByText("60.8 °F")
  fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
  await screen.findByRole("alert")
  expect(screen.getByText("60.8 °F")).toBeTruthy()
})
it("accepts only known URL layout settings", () => {
  expect(parseLayout("outlook")).toBe("outlook")
  expect(parseLayout("planner")).toBe("planner")
  expect(parseLayout("bogus")).toBeUndefined()
})

it("marks a ranch-local date boundary and preserves missing hourly readings", async () => {
  const first = { ...period, start: "2099-12-22T05:00:00Z", end: "2099-12-22T06:00:00Z" }
  const second = {
    ...period,
    start: "2099-12-22T06:00:00Z",
    end: "2099-12-22T07:00:00Z",
    temperature_c: null,
  }
  fetchMock.mockResolvedValue(
    Response.json({
      ...data,
      forecasts: {
        ...data.forecasts,
        open_meteo: { ...data.forecasts.open_meteo, hourly: [first, second] },
      },
    })
  )
  renderWeather("outlook")
  await screen.findByRole("heading", { name: "Next 24 hours" })
  expect(screen.getByLabelText("Tuesday")).toBeTruthy()
  expect(screen.getByLabelText(/Unknown condition|—, Clear/)).toBeTruthy()
})

it("defaults to NWS when Open-Meteo is unavailable", async () => {
  fetchMock.mockResolvedValue(
    Response.json({
      ...data,
      forecasts: {
        ...data.forecasts,
        open_meteo: {
          ...data.forecasts.open_meteo,
          status: "unavailable",
          hourly: [],
          periods: [],
        },
      },
    })
  )
  renderWeather("outlook")
  await screen.findByRole("heading", { name: "NWS forecast" })
  expect(screen.getByRole("button", { name: "NWS" }).getAttribute("aria-pressed")).toBe("true")
})

it("keeps current conditions sourced from ranch sensors, including extra channels", async () => {
  const sensor = (
    stream: string,
    metric: string,
    label: string,
    unit: string,
    value: number,
    channel: number | null = null
  ) => ({
    key: `${stream}/${metric}`,
    stream,
    family: channel == null ? "outdoor" : "temp_humidity",
    channel,
    metric,
    label,
    unit,
    value,
    kind: "gauge",
    observed_at: period.start,
    history: [],
    sample_count: 0,
    occupied_bins: 0,
    expected_bins: 288,
  })
  fetchMock.mockResolvedValue(
    Response.json({
      ...data,
      observation: {
        ...data.observation,
        sensors: [
          sensor("outdoor_array", "air_temperature_c", "Air temperature", "C", 15),
          sensor("outdoor_array", "wind_speed_mps", "Wind speed", "m/s", 2),
          sensor("outdoor_array", "wind_direction_deg", "Wind direction", "degree", 120),
          sensor("temp_humidity:1", "air_temperature_c", "Air temperature", "C", 25, 1),
          sensor(
            "temp_humidity:1",
            "battery_state_code",
            "Source-reported battery state code",
            "",
            0,
            1
          ),
        ],
      },
    })
  )
  renderWeather("outlook")
  const region = await screen.findByRole("region", { name: "Right now" })
  expect(region.textContent).toContain("59 °F")
  expect(region.textContent).toContain("Ranch station")
  expect(region.textContent).toContain("ESE · 120°")
  expect(region.textContent).not.toContain("Open-Meteo")
  expect(region.textContent).not.toContain("68°")
  const group = screen.getByText("More station sensors").closest("details")!
  group.open = true
  const widget = screen.getByText("Temperature & humidity 1").closest("details")!
  widget.open = true
  fireEvent(widget, new Event("toggle"))
  await screen.findByRole("heading", { name: "Source-reported battery state code" })
})
