import { Battery, House, Sun } from "lucide-react"
import type { DashboardData } from "@/types"
import { formatKwh, formatNumber, formatPercent } from "./format"

function watts(value: number) {
  return `${formatNumber(value, 0)} W`
}

export function PowerSummary({ data, previous }: { data: DashboardData; previous: boolean }) {
  const { snapshot, daily, today } = data
  const {
    solar_input_w: solar,
    load_w: usage,
    battery_soc_pct: level,
    battery_net_w: net,
  } = snapshot
  const day = daily.days.find((row) => row.date === today.date)
  const balance = solar - usage
  const comparison =
    solar === 0
      ? "No solar power"
      : balance > 0
        ? `${watts(balance)} more than the ranch is using`
        : balance < 0
          ? `${watts(-balance)} less than the ranch is using`
          : "Solar matches ranch use"
  const battery =
    net > 0
      ? `Charging at ${watts(net)}`
      : net < 0
        ? `Supplying ${watts(-net)}`
        : "Neither charging nor supplying power"
  return (
    <section className="space-y-3" aria-labelledby="power-heading">
      <h2 id="power-heading" className="text-xl font-semibold tracking-tight">
        {previous ? "Last known readings" : "Right now"}
      </h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <div className="col-span-2 rounded-2xl bg-amber-50 p-4 dark:bg-[#2a2119] sm:col-span-1">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-300">
            <Sun className="size-5" aria-hidden />
            Solar power
          </h3>
          <p className="my-2 text-4xl font-bold tracking-tight tabular-nums">{watts(solar)}</p>
          <p className="text-sm">{comparison}</p>
        </div>
        <div className="min-w-0 rounded-2xl bg-sky-50 p-3 dark:bg-[#102632] sm:p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-sky-900 dark:text-sky-300">
            <House className="size-4" aria-hidden />
            Ranch use
          </h3>
          <p className="my-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
            {watts(usage)}
          </p>
          {day && <p className="text-sm">Peak use {watts(day.peak_load_w)}</p>}
        </div>
        <div className="min-w-0 rounded-2xl bg-emerald-50 p-3 dark:bg-[#102720] sm:p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-300">
            <Battery className="size-5" aria-hidden />
            Battery
          </h3>
          <p className="my-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
            {level == null ? "Unknown" : formatPercent(level)}
          </p>
          {level != null && (
            <div
              aria-hidden
              className="mb-2 h-2 overflow-hidden rounded-full bg-emerald-900/10 dark:bg-white/10"
            >
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{ width: `${Math.max(0, Math.min(100, level))}%` }}
              />
            </div>
          )}
          <p className="text-sm">{battery}</p>
        </div>
      </div>
      {snapshot.grid_w !== 0 && (
        <p className="text-sm">
          {snapshot.grid_w > 0 ? "Drawing from the grid" : "Sending to the grid"} ·{" "}
          {watts(Math.abs(snapshot.grid_w))}
        </p>
      )}
      <div className="rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">{previous ? `Energy on ${today.date}` : "Today so far"}</h2>
        <dl className="my-3 grid grid-cols-2 gap-3">
          {(
            [
              ["Solar generated", day?.solar_kwh],
              ["Ranch used", day?.load_kwh],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">
                {value == null ? "No reading" : formatKwh(value)}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground">
          Watts (W) show power at one moment. Kilowatt-hours (kWh) add up energy over time.
        </p>
        {day && (!daily.energy_counter_scale_validated || day.partial) && (
          <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
            {!daily.energy_counter_scale_validated &&
              "Treat these totals as estimates. We haven’t verified them yet."}{" "}
            {day.partial && "Some readings are missing."}
          </p>
        )}
      </div>
    </section>
  )
}
