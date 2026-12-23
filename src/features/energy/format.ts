const dateLabelFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
})

const monthLabelFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  year: "2-digit",
})

export function formatWatts(value: number | null | undefined) {
  if (!isFiniteNumber(value)) {
    return "n/a"
  }

  const abs = Math.abs(value)
  if (abs >= 1000) {
    return `${formatNumber(value / 1000, 1)} kW`
  }

  return `${formatNumber(value, 0)} W`
}

export function formatKwh(value: number | null | undefined) {
  if (!isFiniteNumber(value)) {
    return "n/a"
  }

  return `${formatNumber(value, 1)} kWh`
}

export function formatPercent(value: number | null | undefined) {
  if (!isFiniteNumber(value)) {
    return "n/a"
  }

  return `${formatNumber(value, 1)}%`
}

export function formatNumber(value: number | null | undefined, maximumFractionDigits = 1) {
  if (!isFiniteNumber(value)) {
    return "n/a"
  }

  return value.toLocaleString(undefined, { maximumFractionDigits })
}

export function formatDuration(seconds: number | null | undefined) {
  if (!isFiniteNumber(seconds)) {
    return "n/a"
  }

  if (seconds < 60) {
    return `${Math.round(seconds)} sec`
  }

  if (seconds < 3600) {
    return `${formatNumber(seconds / 60, 1)} min`
  }

  return `${formatNumber(seconds / 3600, 1)} hr`
}

export function ageLabel(seconds: number | null | undefined) {
  if (!isFiniteNumber(seconds)) {
    return "unknown age"
  }

  if (seconds < 60) {
    return "<1 min old"
  }

  if (seconds < 3600) {
    return `${Math.round(seconds / 60)} min old`
  }

  if (seconds < 86400) {
    return `${formatNumber(seconds / 3600, 1)} hr old`
  }

  return `${formatNumber(seconds / 86400, 1)} days old`
}

export function formatDate(value: string) {
  return dateLabelFormatter.format(new Date(`${value}T00:00:00`))
}

export function formatMonth(value: string) {
  return monthLabelFormatter.format(new Date(`${value}-01T00:00:00`))
}

export function formatTime(value: number, timezone: string) {
  const date = new Date(value)
  if (!Number.isFinite(value) || Number.isNaN(date.getTime())) {
    return "n/a"
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
  }).format(date)
}

export function formatNullableDateTime(value: string | null, timezone: string) {
  if (!value) return "n/a"
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
  }).format(new Date(value))
}

export function roundForChart(value: number | null | undefined) {
  return isFiniteNumber(value) ? Number(value.toFixed(2)) : null
}

export function toKw(value: number) {
  return Number((value / 1000).toFixed(2))
}

export function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

export function average(values: number[]) {
  const finiteValues = values.filter(isFiniteNumber)
  if (finiteValues.length === 0) {
    return null
  }

  return sum(finiteValues) / finiteValues.length
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

// Match the ten-minute gap threshold in the production sample coverage calculation.
export function withChartGaps<T, G>(
  rows: T[],
  timestamp: (row: T) => number,
  maxInterval: number,
  gap: (midpoint: number) => G
) {
  const result: (T | G)[] = []
  rows.forEach((row, index) => {
    if (index > 0) {
      const previous = timestamp(rows[index - 1])
      const current = timestamp(row)
      if (current - previous > maxInterval) result.push(gap((previous + current) / 2))
    }
    result.push(row)
  })
  return result
}
