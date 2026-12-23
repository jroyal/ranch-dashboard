import type { Measurement, Observation } from "./types"

const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })

const rainFormat = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function amount(value: number | null | undefined, unit: string) {
  const formatter = unit === "in" || unit === "in/hr" ? rainFormat : numberFormat
  if (formatter === rainFormat && value != null && value > 0 && value < 0.005)
    return `<0.01 ${unit}`
  return value == null || !Number.isFinite(value)
    ? "—"
    : `${formatter.format(value)}${unit === "%" || unit === "°" ? "" : " "}${unit}`.trim()
}

export function temperature(value: number | null | undefined) {
  return amount(value == null ? null : (value * 9) / 5 + 32, "°F")
}

export function displayUnit(unit: string) {
  if (unit === "C" || unit === "°C") return "°F"
  if (unit === "m/s") return "mph"
  if (unit === "degree") return "°"
  if (unit === "W/m2") return "W/m²"
  if (unit === "mm") return "in"
  if (unit === "mm/h") return "in/hr"
  return unit
}

export function displayValue(value: number | null, unit: string) {
  if (value == null || !Number.isFinite(value)) return null
  if (unit === "C" || unit === "°C") return value * 1.8 + 32
  if (unit === "m/s") return value * 2.236936
  if (unit === "mm" || unit === "mm/h") return value / 25.4
  return value
}

export function sensorValue(record: Measurement | undefined) {
  if (!record) return "—"
  return amount(displayValue(record.value, record.unit), displayUnit(record.unit))
}

export function measurement(observation: Observation, key: string) {
  return sensorValue(observation.measurements[key])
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
