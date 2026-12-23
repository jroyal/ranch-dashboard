import type { Observation, StationSensor } from "./types"

// WMO Magnus approximation over liquid water, with temperature in Celsius.
export function dewPoint(c: number | null | undefined, rh: number | null | undefined) {
  if (
    c == null ||
    rh == null ||
    !Number.isFinite(c) ||
    !Number.isFinite(rh) ||
    rh <= 0 ||
    rh > 100 ||
    c < -45 ||
    c > 60
  )
    return null
  const gamma = Math.log(rh / 100) + (17.62 * c) / (243.12 + c)
  return (243.12 * gamma) / (17.62 - gamma)
}

export function withDewPoint(observation: Observation): Observation {
  const sensors = observation.sensors ?? []
  const temperature = sensors.find((s) => s.key === "outdoor_array/air_temperature_c")
  const humidity = sensors.find((s) => s.key === "outdoor_array/relative_humidity_pct")
  const humidityAt = new Map(humidity?.history.map((point) => [point.observed_at, point.value]))
  const history = (temperature?.history ?? []).map((point) => ({
    ...point,
    value: dewPoint(point.value, humidityAt.get(point.observed_at)),
  }))
  const count = history.filter((p) => p.value != null).length
  const value = dewPoint(
    observation.measurements.air_temperature_c?.value,
    observation.measurements.relative_humidity_pct?.value
  )
  const derived: StationSensor = {
    key: "outdoor_array/dew_point_c",
    stream: "outdoor_array",
    family: "outdoor",
    channel: null,
    metric: "dew_point_c",
    unit: "C",
    kind: "gauge",
    label: "Dew point",
    observed_at: observation.observed_at,
    value,
    history,
    sample_count: count,
    occupied_bins: count,
    expected_bins: temperature?.expected_bins ?? 288,
  }
  return { ...observation, sensors: [...sensors, derived] }
}
