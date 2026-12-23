import { useState } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { App } from "@/App"
import { roundForChart, withChartGaps } from "./format"
import type { DashboardData } from "@/types"

const data: DashboardData = {
  snapshot: {
    source: "test",
    sample_time_utc: "2026-12-22T00:00:00Z",
    eg4_timestamp: null,
    age_seconds: 60,
    stale: false,
    online: true,
    solar_input_w: 1000,
    load_w: 500,
    battery_soc_pct: 90,
    battery_charge_w: 100,
    battery_discharge_w: 0,
    battery_net_w: 100,
    grid_w: 0,
  },
  today: { timezone: "UTC", date: "2026-12-22", points: [] },
  daily: {
    timezone: "UTC",
    energy_counter_scale: 1,
    energy_counter_scale_validated: true,
    load_counter_candidates: [],
    days: [],
  },
  monthly: { timezone: "UTC", months: [], ytd: [] },
  battery: { timezone: "UTC", capacity_configured: false, days: [] },
  quality: {
    sample_count: 0,
    first_sample_utc: null,
    last_sample_utc: null,
    latest_sample_age_seconds: null,
    days: [],
  },
  unusual: {
    timezone: "UTC",
    top_solar_days: [],
    low_solar_days: [],
    high_load_days: [],
    largest_load_spikes: [],
    lowest_soc_days: [],
    longest_gap_days: [],
    solar_surplus_days: [],
    solar_deficit_days: [],
  },
}

let client: QueryClient
const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0, gcTime: Infinity } } })
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  cleanup()
  client.clear()
  vi.unstubAllGlobals()
})

function TestEnergy() {
  const [tab, setTab] = useState<"history" | "quality" | "unusual">()
  return <App tab={tab} onTab={setTab} />
}
function renderEnergy() {
  render(
    <QueryClientProvider client={client}>
      <TestEnergy />
    </QueryClientProvider>
  )
}

function response(snapshot = data.snapshot) {
  return Response.json({ ...data, snapshot })
}

describe("Energy dashboard", () => {
  it("loads and refreshes the dashboard through the API", async () => {
    fetchMock
      .mockResolvedValueOnce(response())
      .mockResolvedValueOnce(response({ ...data.snapshot, solar_input_w: 2000 }))
    renderEnergy()
    await screen.findByText("1,000", { selector: ".reading" })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/dashboard$/),
      expect.objectContaining({
        headers: { Accept: "application/json" },
        signal: expect.any(AbortSignal),
      })
    )

    fireEvent.click(screen.getByRole("button", { name: "Refresh energy" }))
    await screen.findByText("2,000", { selector: ".reading" })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("keeps the last successful data when a refresh fails and recovers on retry", async () => {
    fetchMock.mockResolvedValueOnce(response())
    renderEnergy()
    await screen.findByText("1,000", { selector: ".reading" })
    fetchMock.mockImplementation(async () => new Response(null, { status: 503 }))

    fireEvent.click(screen.getByRole("button", { name: "Refresh energy" }))
    await screen.findByText("Refresh failed")
    expect(screen.getByText("1,000", { selector: ".reading" })).toBeTruthy()
    expect(screen.getByText("Last known readings")).toBeTruthy()
    expect(screen.getByText(/HTTP 503/)).toBeTruthy()

    fetchMock.mockImplementation(async () => response({ ...data.snapshot, solar_input_w: 2000 }))
    fireEvent.click(screen.getByRole("button", { name: "Refresh energy" }))
    await screen.findByText("2,000", { selector: ".reading" })
    expect(screen.queryByText("Refresh failed")).toBeNull()
  })

  it("shows a warning for stale samples", async () => {
    fetchMock.mockResolvedValueOnce(response({ ...data.snapshot, stale: true, age_seconds: 900 }))
    renderEnergy()
    await screen.findByText("Readings are out of date")
    expect(screen.getByText("1,000", { selector: ".reading" })).toBeTruthy()
    expect(screen.getByText(/^Updated/).getAttribute("datetime")).toBe(
      data.snapshot.sample_time_utc
    )
  })

  it("shows an initial load failure without dashboard data", async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 503 }))
    renderEnergy()
    await screen.findByText("Dashboard data unavailable")
    expect(screen.queryByText("Solar power")).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("distinguishes battery supply from idle and missing charge levels", async () => {
    fetchMock
      .mockResolvedValueOnce(
        response({ ...data.snapshot, solar_input_w: 0, battery_net_w: -500, battery_soc_pct: null })
      )
      .mockResolvedValueOnce(response({ ...data.snapshot, battery_net_w: 0 }))
    renderEnergy()
    await screen.findByText("Supplying 500 W")
    expect(screen.getByText("Unknown")).toBeTruthy()
    expect(screen.getByText("No solar power")).toBeTruthy()
    expect(screen.getAllByText("No reading")).toHaveLength(2)
    fireEvent.click(screen.getByRole("button", { name: "Refresh energy" }))
    await screen.findByText("Idle")
  })
  it("uses the ranch date for energy totals and identifies unverified readings", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({
        ...data,
        daily: {
          ...data.daily,
          energy_counter_scale_validated: false,
          days: [
            { date: data.today.date, solar_kwh: 2.2, load_kwh: 2.6, peak_load_w: 880 },
            { date: "2026-12-21", solar_kwh: 8, load_kwh: 7, peak_load_w: 910 },
          ],
        },
      })
    )
    renderEnergy()
    await screen.findByText("2.2 kWh")
    expect(screen.getByText("2.6 kWh")).toBeTruthy()
    expect(screen.getByText(/Treat these totals as estimates/)).toBeTruthy()
    expect(screen.getByText("500 W more than the ranch is using")).toBeTruthy()
    expect(screen.getByText("Charging at 100 W")).toBeTruthy()
    expect(screen.queryByText("8 kWh")).toBeNull()
  })

  it("sets the five-minute polling and stale intervals", async () => {
    fetchMock.mockResolvedValueOnce(response())
    renderEnergy()
    await screen.findByText("1,000", { selector: ".reading" })
    const query = client.getQueryCache().find({ queryKey: ["energy", "dashboard"] })
    expect(query?.options).toMatchObject({
      refetchInterval: 300_000,
      staleTime: 300_000,
      retry: 1,
    })
  })
})

it("keeps missing energy distinct from zero and breaks lines at gaps", () => {
  expect(roundForChart(null)).toBeNull()
  expect(roundForChart(0)).toBe(0)
  expect(
    withChartGaps(
      [0, 10, 30],
      (time) => time,
      10,
      () => null
    )
  ).toEqual([0, 10, null, 30])
})
it("keeps chart controls and data quality behind Energy history", async () => {
  fetchMock.mockResolvedValueOnce(response())
  renderEnergy()
  const summary = await screen.findByText("Energy history")
  expect(screen.queryByRole("tab", { name: "Data quality" })).toBeNull()
  fireEvent.click(summary)
  fireEvent.click(await screen.findByRole("tab", { name: "Data quality" }))
  await screen.findByText("Average coverage")
  fireEvent.click(screen.getByRole("tab", { name: "Unusual days" }))
  await screen.findByText("No complete days to compare")
})

it("does not infer a power balance from missing readings", async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({ ...data, snapshot: { ...data.snapshot, solar_input_w: null, load_w: null } })
  )
  renderEnergy()
  await screen.findByText("Solar power")
  expect(screen.getAllByText("—")).toHaveLength(2)
  expect(screen.queryByText("Solar matches ranch use")).toBeNull()
})
