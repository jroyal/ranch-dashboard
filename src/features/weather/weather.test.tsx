import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { WeatherContent as WeatherPage } from "./WeatherPage"
import type { Forecast, WeatherData } from "./types"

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

function renderWeather() {
  render(
    <QueryClientProvider client={client}>
      <WeatherPage />
    </QueryClientProvider>
  )
}

it("renders the station and both independent hourly and daily outlooks", async () => {
  fetchMock.mockResolvedValue(Response.json(data))
  renderWeather()
  await screen.findByRole("button", { name: /Outdoor.*60.8 °F/ })
  expect(screen.queryByText("Available")).toBeNull()
  expect(screen.getByRole("heading", { name: "Forecast" })).toBeTruthy()
  expect(screen.getByRole("button", { name: /Rainfall.*0.00 in/ })).toBeTruthy()
  expect(screen.getByRole("link", { name: "Open-Meteo" })).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: "NWS" }))
  expect(screen.getByRole("link", { name: "NWS" })).toBeTruthy()
  expect(localStorage.getItem("ranch-weather-source")).toBe("nws")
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
  renderWeather()
  await screen.findByRole("button", { name: /Outdoor.*60.8 °F/ })
  fireEvent.click(screen.getByRole("button", { name: "NWS" }))
  expect(screen.getByText("Provider unavailable")).toBeTruthy()
})
it("reports a failed weather API refresh", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json(data))
    .mockResolvedValue(new Response(null, { status: 503 }))
  renderWeather()
  await screen.findByRole("button", { name: /Outdoor.*60.8 °F/ })
  fireEvent.click(screen.getByRole("button", { name: "Refresh weather" }))
  await screen.findByRole("alert")
  expect(screen.getByRole("button", { name: /Outdoor.*60.8 °F/ })).toBeTruthy()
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
  renderWeather()
  await screen.findByRole("heading", { name: "Next 24 hours" })
  expect(
    screen
      .getByRole("region", { name: "Next 24 hours" })
      .querySelectorAll('svg[aria-label^="Moon phase:"]')
  ).toHaveLength(0)
  expect(screen.queryByRole("heading", { name: "Moon phase" })).toBeNull()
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
  renderWeather()
  await screen.findByRole("heading", { name: "Forecast" })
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
        measurements: {
          ...data.observation.measurements,
          rain_hour_mm: { value: 0, unit: "mm" },
          rain_24h_mm: { value: 0.4064, unit: "mm" },
        },
        sensors: [
          sensor("rain:piezo", "rain_day_mm", "Piezo", "mm", 254),
          sensor("rain:traditional", "rain_week_mm", "Weekly", "mm", 13.6906),
          sensor("rain:traditional", "rain_month_mm", "Monthly", "mm", 15.3924),
          sensor("rain:traditional", "rain_year_mm", "Yearly", "mm", 689.4068),
          sensor("outdoor_array", "air_temperature_c", "Air temperature", "C", 15),
          sensor("outdoor_array", "wind_speed_mps", "Wind speed", "m/s", 2),
          sensor("outdoor_array", "wind_direction_deg", "Wind direction", "degree", 120),
          sensor("rain:traditional", "rain_day_mm", "Daily rain", "mm", 25.4),
          sensor("rain:traditional", "rain_rate_mm_h", "Rain rate", "mm/h", 0.254),
          sensor("indoor", "air_temperature_c", "Air temperature", "C", 20),
          sensor("temp_humidity:2", "air_temperature_c", "Air temperature", "C", 10, 2),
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
  renderWeather()
  const region = await screen.findByRole("region", { name: "Right now" })
  const rain = screen.getByRole("region", { name: "Rainfall" })
  for (const value of ["1.00 in", "0.00 in", "0.02 in", "0.54 in", "0.61 in", "27.14 in"])
    expect(rain.textContent).toContain(value)
  expect(rain.textContent).not.toContain("10.00 in")
  expect(screen.getByText("Event").nextElementSibling?.textContent).toBe("—")
  expect(region.textContent).toContain("0.01 in/hr")
  expect(region.textContent).toContain("59 °F")
  expect(region.textContent).not.toContain("Ranch station")
  expect(region.textContent).toContain("ESE (120°)")
  expect(region.textContent).not.toContain("Open-Meteo")
  expect(region.textContent).not.toContain("68°")
  expect(screen.getByRole("button", { name: /Outdoor.*59 °F/ })).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: /Barn.*68 °F/ }))
  expect(screen.getByText("Barn history")).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: /Trailer.*77 °F/ }))
  expect(screen.queryByText("Barn history")).toBeNull()
  expect(screen.queryByText(/location unconfirmed/i)).toBeNull()
  expect(screen.getByText("Last 24 hours")).toBeTruthy()
  await screen.findByRole("heading", { name: "Battery status" })
  const wind = screen.getByRole("button", { name: /^Wind/ })
  fireEvent.click(wind)
  expect(wind.getAttribute("aria-expanded")).toBe("true")
  expect(screen.queryByText("Trailer history")).toBeNull()
  const rainfall = screen.getByRole("button", { name: /^Rainfall/ })
  fireEvent.click(rainfall)
  expect(wind.getAttribute("aria-expanded")).toBe("false")
  expect(screen.getByText("Rainfall history")).toBeTruthy()
  fireEvent.click(rainfall)
  expect(rainfall.getAttribute("aria-expanded")).toBe("false")
  expect(screen.getByText("Temperature & humidity 2")).toBeTruthy()
  expect(screen.queryByText("Temperature & humidity 1")).toBeNull()
})

it("shows a single receipt time with stale readings", async () => {
  fetchMock.mockResolvedValue(
    Response.json({
      ...data,
      observation: { ...data.observation, status: "stale", received_at: "2099-12-22T12:05:00Z" },
    })
  )
  renderWeather()
  await screen.findByText("Stale data")
  expect(screen.getByText(/Updated .*6:05/)).toBeTruthy()
  expect(screen.queryByText(/^Observed/)).toBeNull()
})

it("hides the extra sensor section when only barometric pressure remains", async () => {
  const sensors = ["pressure_relative_hpa", "pressure_absolute_hpa"].map((metric) => ({
    key: `indoor/${metric}`,
    metric,
    stream: "indoor",
    family: "indoor",
    label: "Pressure",
    unit: "hPa",
    value: 1013,
  }))
  fetchMock.mockResolvedValue(
    Response.json({ ...data, observation: { ...data.observation, sensors } })
  )
  renderWeather()
  await screen.findByText("Right now")
  expect(screen.queryByText(/More station sensors/)).toBeNull()
  expect(screen.queryByText(/1013|1,013/)).toBeNull()
})
