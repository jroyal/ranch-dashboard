import { useId } from "react"

export function WeatherIcon({
  summary,
  night = false,
  className = "size-9",
}: {
  summary: string | null
  night?: boolean
  className?: string
}) {
  const id = useId()
  const fill = (name: string) => `url(#${id}-${name})`
  const description = summary?.toLowerCase() ?? ""
  const thunder = /thunder|storm/.test(description)
  const frozen = /snow|sleet|ice|hail/.test(description)
  const wet = /rain|drizzle|shower/.test(description)
  const fog = /fog|mist/.test(description)
  const partly = /partly|mostly sunny|mostly clear/.test(description)
  const clear = /clear|sunny/.test(description) && !partly
  const cloud = !clear || thunder || frozen || wet || fog
  const celestial = clear || partly

  if (!summary) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r="17"
          fill="none"
          stroke="currentColor"
          strokeOpacity=".4"
          strokeWidth="2"
        />
        <text x="24" y="31" textAnchor="middle" fontSize="22" fill="currentColor" opacity=".65">
          ?
        </text>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-sun`} cx=".35" cy=".25" r=".85">
          <stop stopColor="#fff9a5" />
          <stop offset=".55" stopColor="#ffcd49" />
          <stop offset="1" stopColor="#f4862d" />
        </radialGradient>
        <linearGradient id={`${id}-moon`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#f7e3ff" />
          <stop offset=".45" stopColor="#c69aff" />
          <stop offset="1" stopColor="#7954ec" />
        </linearGradient>
        <linearGradient id={`${id}-cloud`} x1="0" y1="0" x2=".6" y2="1">
          <stop stopColor="#f3f5ff" />
          <stop offset=".45" stopColor="#adb8d6" />
          <stop offset="1" stopColor="#63718e" />
        </linearGradient>
        <linearGradient id={`${id}-back`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#c6b8f2" />
          <stop offset="1" stopColor="#606f8e" />
        </linearGradient>
        <linearGradient id={`${id}-rain`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#80e7ff" />
          <stop offset="1" stopColor="#2697e8" />
        </linearGradient>
      </defs>
      {celestial && !night && (
        <g transform={partly ? "translate(-5 -5) scale(.83)" : undefined}>
          <g stroke="#ffb74d" strokeWidth="2.8" strokeLinecap="round">
            {Array.from({ length: 8 }, (_, index) => (
              <path key={index} d="M24 3v5" transform={`rotate(${index * 45} 24 24)`} />
            ))}
          </g>
          <circle cx="24" cy="24" r="12" fill={fill("sun")} stroke="#f8b543" strokeWidth="1" />
        </g>
      )}
      {celestial && night && (
        <g transform={partly ? "translate(-3 -5) scale(.85)" : undefined}>
          <path
            d="M24 5a19 19 0 1 0 19 25A16 16 0 0 1 24 5Z"
            fill={fill("moon")}
            stroke="#d8b5ff"
            strokeWidth=".8"
          />
          <path
            d="M33 7l1.6 4.3L39 13l-4.4 1.7L33 19l-1.7-4.3L27 13l4.3-1.7ZM41 20l.9 2.7 2.8.8-2.8 1L41 27l-.9-2.5-2.7-1 2.7-.8Z"
            fill="#ffde88"
          />
        </g>
      )}
      {cloud && (
        <g transform={partly ? "translate(6 6) scale(.87)" : undefined}>
          <path
            d="M13 30a8 8 0 0 1-1-16 10 10 0 0 1 19-2 8 8 0 0 1 4 15Z"
            fill={fill("back")}
            stroke="#d1d7f1"
            strokeWidth=".8"
          />
          <path
            d="M15 34a8 8 0 0 1-1-16 11 11 0 0 1 20 3 7 7 0 0 1 2 13Z"
            fill={fill("cloud")}
            stroke="#e3e5f0"
            strokeWidth=".8"
          />
        </g>
      )}
      {wet && !thunder && (
        <g fill={fill("rain")}>
          {[15, 25, 35].map((x, index) => (
            <path key={x} d={`M${x} ${37 + (index % 2) * 2}q-6 6-3 8q5 2 3-8Z`} />
          ))}
        </g>
      )}
      {thunder && (
        <path
          d="M26 29l-8 10h7l-3 8 13-13h-8l4-5Z"
          fill="#ffd168"
          stroke="#f6ac43"
          strokeWidth=".75"
        />
      )}
      {frozen && (
        <g stroke="#e0f3ff" strokeWidth="1.6" strokeLinecap="round">
          {[15, 27, 38].map((x) => (
            <path key={x} d={`M${x} 37v8m-4-4h8m-7-3 6 6m-6 0 6-6`} />
          ))}
        </g>
      )}
      {fog && (
        <g stroke="#9eaec7" strokeWidth="2.5" strokeLinecap="round">
          <path d="M7 39h31M14 44h27" />
        </g>
      )}
    </svg>
  )
}
