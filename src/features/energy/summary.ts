import type { DashboardData, DailyRow } from "@/types"
import {
  average,
  sum,
  formatNumber,
  formatKwh,
  formatWatts,
  formatPercent,
  formatDuration,
} from "./format"

export function buildSummary(data: DashboardData) {
  const daysWithEnergy = data.daily.days.filter(
    (day) => day.solar_kwh !== null || day.load_kwh !== null
  )
  const totalSolarKwh = sum(daysWithEnergy.map((day) => day.solar_kwh ?? 0))
  const totalLoadKwh = sum(daysWithEnergy.map((day) => day.load_kwh ?? 0))
  const solarLoadRatio =
    totalLoadKwh > 0
      ? `${formatNumber((totalSolarKwh / totalLoadKwh) * 100, 0)}% of load`
      : "No load"
  const recentLoadAverage = average(daysWithEnergy.slice(-14).map((day) => day.load_kwh ?? 0))

  return {
    dayCount: daysWithEnergy.length,
    totalSolarKwh,
    totalLoadKwh,
    solarLoadRatio,
    loadPressure:
      recentLoadAverage === null ? "No baseline" : `${formatKwh(recentLoadAverage)} avg`,
  }
}

export function unusualRow(
  signal: string,
  day: DailyRow | undefined,
  metric: string,
  value: number | null | undefined,
  unit: "kWh" | "W" | "%" | "seconds"
) {
  let formattedValue = "n/a"

  if (unit === "kWh") {
    formattedValue = formatKwh(value)
  } else if (unit === "W") {
    formattedValue = formatWatts(value ?? null)
  } else if (unit === "%") {
    formattedValue = formatPercent(value ?? null)
  } else if (unit === "seconds") {
    formattedValue = formatDuration(value ?? null)
  }

  return {
    signal,
    day,
    metric,
    formattedValue,
  }
}
