export type WeatherStatus = "ok" | "stale" | "unavailable" | "missing"

export interface Measurement {
  value: number | null
  unit: string
}

export interface StationSensor {
  key: string
  stream: string
  family: string
  channel: number | null
  metric: string
  label: string
  unit: string
  kind: string
  value: number | null
  observed_at: string | null
  history: { observed_at: string; value: number | null }[]
  sample_count: number
  occupied_bins: number
  expected_bins: number
}

export interface Observation {
  source: "Ecowitt"
  status: WeatherStatus
  observed_at: string | null
  received_at: string | null
  timestamp_basis: string | null
  age_seconds: number | null
  error: string | null
  sensors?: StationSensor[]
  measurements: Record<string, Measurement>
  history: { observed_at: string; measurements: Record<string, number | null> }[]
}

export interface ForecastPeriod {
  start: string
  end: string | null
  name: string
  temperature_c: number | null
  temperature_min_c?: number | null
  is_daytime?: boolean | null
  precipitation_probability_pct: number | null
  wind_speed: string | null
  summary: string | null
}

export interface Forecast {
  source: "NWS" | "Open-Meteo"
  status: WeatherStatus
  fetched_at: string | null
  error: string | null
  attribution_url: string
  hourly: ForecastPeriod[]
  periods: ForecastPeriod[]
}

export interface WeatherData {
  observation: Observation
  timezone: string
  forecasts: { nws: Forecast; open_meteo: Forecast }
}

export type WeatherLayout = "outlook" | "planner"

export function parseLayout(value: unknown): WeatherLayout | undefined {
  return value === "outlook" || value === "planner" ? value : undefined
}
