import type { Observation, WeatherStatus } from "./types"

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

export function weatherStatusLine(
  status: WeatherStatus,
  timestamp: string | null,
  timezone: string,
  label: string
) {
  const warning = {
    ok: "",
    stale: "Stale data",
    missing: "No observations",
    unavailable: "Unavailable",
  }[status]
  return [warning, timestamp && `${label} ${dateTime(timestamp, timezone)}`]
    .filter(Boolean)
    .join(" · ")
}

export function stationStatusLine(observation: Observation, timezone: string) {
  const label = observation.received_at
    ? "Received"
    : observation.timestamp_basis === "source"
      ? "Observed"
      : "Sample time"
  return weatherStatusLine(
    observation.status,
    observation.received_at ?? observation.observed_at,
    timezone,
    label
  )
}
