import type { Observation } from "./types"

export const metrics = [
  { key: "air_temperature_c", label: "Temperature" },
  { key: "relative_humidity_pct", label: "Humidity" },
  { key: "wind_speed_mps", label: "Wind" },
  { key: "wind_gust_mps", label: "Wind gust" },
  { key: "wind_direction_deg", label: "Wind direction" },
  { key: "pressure_relative_hpa", label: "Pressure" },
  { key: "rain_rate_mm_h", label: "Rain rate" },
  { key: "rain_day_mm", label: "Rain today" },
  { key: "solar_irradiance_w_m2", label: "Solar irradiance" },
  { key: "uv_index", label: "UV index" },
] as const

const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })

export function amount(value: number | null | undefined, unit: string) {
  return value == null || !Number.isFinite(value)
    ? "—"
    : `${numberFormat.format(value)}${unit === "%" || unit === "°" ? "" : " "}${unit}`.trim()
}

export function temperature(value: number | null | undefined) {
  return amount(value == null ? null : (value * 9) / 5 + 32, "°F")
}

export function measurement(observation: Observation, key: string) {
  const record = observation.measurements[key]
  if (record?.unit === "C") return temperature(record.value)
  if (record?.unit === "m/s")
    return amount(record.value == null ? null : record.value * 2.236936, "mph")
  const unit =
    record?.unit === "degree" ? "°" : record?.unit === "W/m2" ? "W/m²" : (record?.unit ?? "")
  return amount(record?.value, unit)
}

export function localTime(
  value: string | null,
  timezone: string,
  options: Intl.DateTimeFormatOptions = {}
) {
  if (!value || !Number.isFinite(Date.parse(value))) return "Unknown"
  return new Intl.DateTimeFormat(undefined, { timeZone: timezone, ...options }).format(
    new Date(value)
  )
}

export function dateTime(value: string | null, timezone: string) {
  return localTime(value, timezone, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  })
}
