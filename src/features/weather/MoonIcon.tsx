import { Body, Illumination, MoonPhase } from "astronomy-engine"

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
