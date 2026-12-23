import { useEffect, useState } from "react"
import { Body, Illumination, MoonPhase, SearchMoonPhase } from "astronomy-engine"
import { localTime } from "./format"

const names = [
  "New moon",
  "Waxing crescent",
  "First quarter",
  "Waxing gibbous",
  "Full moon",
  "Waning gibbous",
  "Last quarter",
  "Waning crescent",
]

export function MoonPhaseSection({ timezone }: { timezone: string }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const { name, percent } = phase(now)
  return (
    <section
      aria-labelledby="moon-heading"
      className="-mx-4 space-y-3 bg-card px-5 py-5 sm:mx-0 sm:rounded-2xl sm:border sm:px-6 dark:bg-black"
    >
      <h2 id="moon-heading" className="text-xl font-semibold tracking-tight">
        Moon phase
      </h2>
      <div className="grid items-center gap-5 sm:grid-cols-2">
        <div className="flex items-center gap-4">
          <MoonIcon date={now} className="size-16" />
          <div>
            <p className="text-lg font-semibold">{name}</p>
            <p className="text-sm text-muted-foreground">{percent}% illuminated</p>
          </div>
        </div>
        <dl className="space-y-2 text-sm">
          {[180, 0].map((target) => {
            const date = SearchMoonPhase(target, now, 32)?.date
            return (
              <div key={target} className="flex flex-wrap justify-between gap-x-3">
                <dt className="text-muted-foreground">
                  {target === 180 ? "Next full moon" : "Next new moon"}
                </dt>
                <dd className="font-medium">
                  {date
                    ? localTime(date.toISOString(), timezone, {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })
                    : "—"}
                </dd>
              </div>
            )
          })}
        </dl>
      </div>
    </section>
  )
}

function phase(now: Date) {
  const angle = MoonPhase(now)
  const fraction = Illumination(Body.Moon, now).phase_fraction
  // The terminator crosses the center at half illumination.
  const radius = 30 * Math.abs(1 - 2 * fraction)
  return {
    angle,
    fraction,
    radius,
    name: names[Math.round(angle / 45) % 8],
    percent: Math.round(fraction * 100),
  }
}

export function MoonIcon({ date, className }: { date: Date; className: string }) {
  if (!Number.isFinite(date.getTime())) return null
  const { angle, fraction, radius, name, percent } = phase(date)
  const label = `Moon phase: ${name}, ${percent}% illuminated`
  return (
    <svg role="img" aria-label={label} viewBox="0 0 64 64" className={className}>
      <title>{label}</title>
      <circle cx="32" cy="32" r="31" fill="#20293b" stroke="#94a3b8" />
      <path
        fill="#ffe6ac"
        transform={angle >= 180 ? "translate(64 0) scale(-1 1)" : undefined}
        d={`M32 2 A30 30 0 0 1 32 62 A${radius} 30 0 0 ${fraction > 0.5 ? 1 : 0} 32 2Z`}
      />
    </svg>
  )
}
