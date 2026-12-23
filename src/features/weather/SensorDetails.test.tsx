import { compassDirection } from "./wind"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { SensorDetails, WindCompass } from "./SensorDetails"
import type { Observation, StationSensor } from "./types"

afterEach(cleanup)

describe("Station details", () => {
  it("uses the meteorological direction from which wind blows", () => {
    expect(compassDirection(0)).toBe("N")
    expect(compassDirection(90)).toBe("E")
    expect(compassDirection(225)).toBe("SW")
    expect(compassDirection(359)).toBe("N")
    expect(compassDirection(22.5)).toBe("NNE")
    expect(compassDirection(337.5)).toBe("NNW")
    expect(compassDirection(-22.5)).toBe("NNW")
    expect(compassDirection(360)).toBe("N")
    render(<WindCompass direction={270} />)
    expect(screen.getByText("Wind from")).toBeTruthy()
    expect(screen.getByText("W", { selector: "p" })).toBeTruthy()
    expect(screen.getByText("270°")).toBeTruthy()
  })

  it("shows sparse data accurately and converts temperature", () => {
    const sensor: StationSensor = {
      key: "outdoor/air_temperature_c",
      stream: "outdoor",
      family: "outdoor",
      channel: null,
      metric: "air_temperature_c",
      label: "Outdoor temperature",
      unit: "C",
      kind: "numeric",
      value: 20,
      observed_at: "2026-12-22T12:00:00Z",
      history: [{ observed_at: "2026-12-22T12:00:00Z", value: 20 }],
      sample_count: 1,
      occupied_bins: 1,
      expected_bins: 288,
    }
    const observation: Observation = {
      source: "Ecowitt",
      status: "ok",
      observed_at: sensor.observed_at,
      received_at: null,
      timestamp_basis: null,
      age_seconds: 0,
      error: null,
      measurements: {},
      history: [],
      sensors: [sensor],
    }
    render(<SensorDetails observation={observation} timezone="UTC" keys={[sensor.key]} />)
    expect(screen.getByLabelText("Temperature history in °F")).toBeTruthy()
    expect(screen.getByText("68 °F")).toBeTruthy()
    expect(screen.queryByRole("table", { hidden: true })).toBeNull()
    expect(screen.queryByText(/^Last reading/)).toBeNull()
  })
})
