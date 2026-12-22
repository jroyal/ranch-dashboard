import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { DashboardData } from "@/types"
import { average, formatNumber, formatPercent, formatNullableDateTime, ageLabel } from "./format"
import { unusualRow } from "./summary"
import { ChartEmpty } from "./panels"

export function QualitySummary({ data }: { data: DashboardData }) {
  const coverageAverage = average(data.quality.days.map((day) => day.coverage_pct))
  const partialDays = data.quality.days.filter((day) => day.partial).length

  return (
    <Card>
      <CardHeader>
        <CardTitle>Source Coverage</CardTitle>
        <CardDescription>SQLite history sample coverage and freshness.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4">
          <MetricDefinition label="Samples" value={formatNumber(data.quality.sample_count, 0)} />
          <MetricDefinition label="Average coverage" value={formatPercent(coverageAverage)} />
          <MetricDefinition label="Partial days" value={formatNumber(partialDays, 0)} />
          <MetricDefinition
            label="First sample"
            value={formatNullableDateTime(data.quality.first_sample_utc)}
          />
          <MetricDefinition
            label="Latest sample"
            value={formatNullableDateTime(data.quality.last_sample_utc)}
          />
          <MetricDefinition
            label="Latest sample age"
            value={ageLabel(data.quality.latest_sample_age_seconds)}
          />
        </dl>
      </CardContent>
    </Card>
  )
}

export function MetricDefinition({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  )
}

export function UnusualDaysTable({ data }: { data: DashboardData }) {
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
      "Highest load",
      data.unusual.high_load_days[0],
      "Load",
      data.unusual.high_load_days[0]?.load_kwh,
      "kWh"
    ),
    unusualRow(
      "Load spike",
      data.unusual.largest_load_spikes[0],
      "Peak load",
      data.unusual.largest_load_spikes[0]?.peak_load_w,
      "W"
    ),
    unusualRow(
      "Lowest SOC",
      data.unusual.lowest_soc_days[0],
      "Min SOC",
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

  if (rows.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unusual Days</CardTitle>
          <CardDescription>Not enough complete historical days to rank outliers.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartEmpty
            title="No unusual days"
            description="Complete daily rows are required for this table."
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Unusual Days</CardTitle>
        <CardDescription>
          Highest and lowest ranked historical days from complete summaries.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Signal</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Metric</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead className="text-right">Coverage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.signal}>
                <TableCell>
                  <Badge variant="outline">{row.signal}</Badge>
                </TableCell>
                <TableCell>{row.day?.date}</TableCell>
                <TableCell>{row.metric}</TableCell>
                <TableCell className="text-right tabular-nums">{row.formattedValue}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPercent(row.day?.coverage_pct)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
