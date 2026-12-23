import { it, expect } from "vitest"
import { windReading } from "./wind"
import type { Observation } from "../weather/types"

function observation(degrees: number | null, speed: number | null = 4): Observation {
  return {
    source: "Ecowitt",
    status: "ok",
    observed_at: null,
    received_at: null,
    timestamp_basis: null,
    age_seconds: 0,
    error: null,
    history: [],
    measurements: {
      wind_speed_mps: { value: speed, unit: "m/s" },
      wind_direction_deg: { value: degrees, unit: "degree" },
      wind_gust_mps: { value: 22, unit: "m/s" },
    },
  }
}

it.each([
  [0, 0, 1],
  [90, -1, 0],
  [180, 0, -1],
  [270, 1, 0],
  [360, 0, 1],
])("moves downwind for bearing %i", (degrees, x, y) => {
  const { flow } = windReading(observation(degrees))
  expect(flow?.x).toBeCloseTo(x)
  expect(flow?.y).toBeCloseTo(y)
})
it("displays the source bearing and steady wind in mph", () => {
  const { flow, label } = windReading(observation(315))
  expect(label).toBe("8.9 mph from NW")
  expect(flow?.x).toBeGreaterThan(0)
  expect(flow?.y).toBeGreaterThan(0)
  expect(flow?.speed).toBe(4)
})
it("never animates stale, calm, missing or invalid readings", () => {
  expect(windReading(observation(null, 0))).toEqual({ label: "Calm" })
  for (const reading of [
    observation(null),
    observation(361),
    observation(0, null),
    observation(0, -1),
    observation(0, NaN),
    observation(0, 0),
  ])
    expect(windReading(reading).flow).toBeUndefined()
  for (const status of ["stale", "missing", "unavailable"] as const)
    expect(windReading({ ...observation(315), status }).flow).toBeUndefined()
})
