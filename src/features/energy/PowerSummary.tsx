import { Updated, Reading } from "@/components/dashboard"
import { Battery, House, Sun } from "lucide-react"
import type { DashboardData } from "@/types"
import { formatKwh, formatNumber, formatPercent } from "./format"

function watts(value: number) {
  if (!Number.isFinite(value)) return "—"
  return `${formatNumber(value, 0)}\u00a0W`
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
    !Number.isFinite(solar) || !Number.isFinite(usage)
      ? null
      : solar === 0
        ? "No solar power"
        : balance > 0
          ? `${watts(balance)} more than the ranch is using`
          : balance < 0
            ? `${watts(-balance)} less than the ranch is using`
            : "Solar matches ranch use"
  const battery = !Number.isFinite(net)
    ? null
    : net > 0
      ? `Charging at ${watts(net)}`
      : net < 0
        ? `Supplying ${watts(-net)}`
        : "Idle"
  return (
    <section className="space-y-3" aria-labelledby="power-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="power-heading" className="section-title">
          {previous ? "Last known readings" : "Right now"}
        </h2>
        <Updated value={snapshot.sample_time_utc} timezone={today.timezone} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <div className="col-span-2 station-card sm:col-span-1">
          <h3 className="tile-label">
            <Sun className="size-4 text-amber-600 dark:text-amber-300" aria-hidden />
            Solar power
          </h3>
          <div className="my-2">
            <Reading value={watts(solar)} />
          </div>
          {comparison && <p className="text-xs leading-5 text-muted-foreground">{comparison}</p>}
        </div>
        <div className="min-w-0 station-card">
          <h3 className="tile-label">
            <House className="size-4 text-sky-600 dark:text-sky-300" aria-hidden />
            Ranch use
          </h3>
          <div className="my-2">
            <Reading value={watts(usage)} />
          </div>
          {day && (
            <p className="text-xs leading-5 text-muted-foreground">
              Peak use {watts(day.peak_load_w)}
            </p>
          )}
        </div>
        <div className="min-w-0 station-card">
          <h3 className="tile-label">
            <Battery className="size-4 text-emerald-600 dark:text-emerald-300" aria-hidden />
            Battery
          </h3>
          <div className="my-2">
            <Reading value={level == null ? "Unknown" : formatPercent(level)} />
          </div>
          {level != null && (
            <div
              aria-hidden
              className="mb-2 h-1.5 overflow-hidden bg-emerald-900/10 dark:bg-white/10"
            >
              <div
                className="h-full bg-emerald-500"
                style={{ width: `${Math.max(0, Math.min(100, level))}%` }}
              />
            </div>
          )}
          {battery && <p className="text-xs leading-5 text-muted-foreground">{battery}</p>}
        </div>
      </div>
      {Number.isFinite(snapshot.grid_w) && snapshot.grid_w !== 0 && (
        <p className="text-sm">
          {snapshot.grid_w > 0 ? "Drawing from the grid" : "Sending to the grid"}{" "}
          {watts(Math.abs(snapshot.grid_w))}
        </p>
      )}
      <div className="pt-3">
        <h2 className="section-title">{previous ? `Energy on ${today.date}` : "Today"}</h2>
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
        {day && (!daily.energy_counter_scale_validated || day.partial) && (
          <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
            {!daily.energy_counter_scale_validated && "Treat these totals as estimates."}{" "}
            {day.partial && "Some readings are missing."}
          </p>
        )}
      </div>
    </section>
  )
}
