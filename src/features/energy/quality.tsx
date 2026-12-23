import { useState } from "react"
import { Button } from "@/components/ui/button"
import type { DashboardData } from "@/types"
import { average, formatNumber, formatPercent, formatNullableDateTime, ageLabel } from "./format"
import { unusualRow } from "./summary"
import { ChartEmpty, ChartPanel } from "./panels"

export function QualitySummary({ data }: { data: DashboardData }) {
  const coverageAverage = average(data.quality.days.map((day) => day.coverage_pct))
  const partialDays = data.quality.days.filter((day) => day.partial).length

  return (
    <ChartPanel title="Readings">
      <dl className="space-y-3">
        <MetricDefinition label="Samples" value={formatNumber(data.quality.sample_count, 0)} />
        <MetricDefinition label="Average coverage" value={formatPercent(coverageAverage)} />
        <MetricDefinition label="Partial days" value={formatNumber(partialDays, 0)} />
        <MetricDefinition
          label="First sample"
          value={formatNullableDateTime(data.quality.first_sample_utc, data.today.timezone)}
        />
        <MetricDefinition
          label="Latest sample"
          value={formatNullableDateTime(data.quality.last_sample_utc, data.today.timezone)}
        />
        <MetricDefinition
          label="Latest sample age"
          value={ageLabel(data.quality.latest_sample_age_seconds)}
        />
      </dl>
    </ChartPanel>
  )
}

function MetricDefinition({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  )
}

export function UnusualDaysTable({ data }: { data: DashboardData }) {
  const [expanded, setExpanded] = useState(false)
  const rows = [
    unusualRow(
      "Best solar",
      data.unusual.top_solar_days[0],
      "Solar",
      data.unusual.top_solar_days[0]?.solar_kwh,
      "kWh"
    ),
    unusualRow(
      "Lowest solar",
      data.unusual.low_solar_days[0],
      "Solar",
      data.unusual.low_solar_days[0]?.solar_kwh,
      "kWh"
    ),
    unusualRow(
      "Most energy used",
      data.unusual.high_load_days[0],
      "Load",
      data.unusual.high_load_days[0]?.load_kwh,
      "kWh"
    ),
    unusualRow(
      "Peak power use",
      data.unusual.largest_load_spikes[0],
      "Peak load",
      data.unusual.largest_load_spikes[0]?.peak_load_w,
      "W"
    ),
    unusualRow(
      "Lowest battery level",
      data.unusual.lowest_soc_days[0],
      "Battery level",
      data.unusual.lowest_soc_days[0]?.min_soc,
      "%"
    ),
    unusualRow(
      "Longest gap",
      data.unusual.longest_gap_days[0],
      "Gap",
      data.unusual.longest_gap_days[0]?.longest_gap_seconds,
      "seconds"
    ),
    unusualRow(
      "Solar surplus",
      data.unusual.solar_surplus_days[0],
      "Margin",
      data.unusual.solar_surplus_days[0]?.solar_load_margin_kwh,
      "kWh"
    ),
    unusualRow(
      "Solar deficit",
      data.unusual.solar_deficit_days[0],
      "Margin",
      data.unusual.solar_deficit_days[0]?.solar_load_margin_kwh,
      "kWh"
    ),
  ].filter((row) => row.day)

  if (rows.length === 0) return <ChartEmpty title="No complete days to compare" />

  return (
    <div className="station-card">
      <dl className="space-y-4">
        {(expanded ? rows : rows.slice(0, 4)).map((row) => (
          <div
            key={row.signal}
            className="grid grid-cols-[1fr_auto] items-baseline gap-x-2 gap-y-1"
          >
            <dt className="font-medium">{row.signal}</dt>
            <dd className="text-right font-semibold tabular-nums">
              <span className="sr-only">{row.metric} </span>
              {row.formattedValue}
            </dd>
            <dd className="text-xs text-muted-foreground">{row.day?.date}</dd>
            <dd className="text-right text-xs text-muted-foreground">
              {formatPercent(row.day?.coverage_pct)} coverage
            </dd>
          </div>
        ))}
      </dl>
      {rows.length > 4 && (
        <Button
          className="mt-3 w-full sm:w-auto"
          variant="ghost"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : "Show more"}
        </Button>
      )}
    </div>
  )
}
