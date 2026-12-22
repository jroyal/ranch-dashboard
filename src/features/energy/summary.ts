import type { DailyRow } from "@/types"
import { formatKwh, formatWatts, formatPercent, formatDuration } from "./format"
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
