import { useEffect, useMemo, useState } from "react"
import { ArrowDown, Pause, Play, Wind } from "lucide-react"
import type L from "leaflet"
import { useWeather } from "../weather/useWeather"
import { drawWind, windReading } from "./wind"

export function WindLayer({ map, suspended }: { map: L.Map; suspended: boolean }) {
  const query = useWeather()
  const observation = query.data?.observation
  const reading = useMemo(() => (observation ? windReading(observation) : null), [observation])
  const flow = query.isError ? undefined : reading?.flow
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    function pauseOnRequest() {
      if (motion.matches) setPaused(true)
    }
    motion.addEventListener("change", pauseOnRequest)
    return () => motion.removeEventListener("change", pauseOnRequest)
  }, [])
  useEffect(() => {
    if (flow && !paused && !suspended) return drawWind(map, flow)
  }, [map, flow, paused, suspended])
  if (suspended) return null
  return (
    <div className="absolute top-20 inset-x-14 mx-auto flex w-fit max-w-[calc(100%-7rem)] items-center gap-1 rounded-xl bg-black/80 px-2 text-xs font-medium text-white tabular-nums sm:text-sm">
      <span role="status" className="flex min-h-10 items-center gap-1.5 px-1">
        {flow ? (
          <ArrowDown
            aria-hidden
            className="size-4 shrink-0"
            style={{ transform: `rotate(${flow.degrees}deg)` }}
          />
        ) : (
          <Wind className="size-4 shrink-0" aria-hidden />
        )}
        {query.isPending ? "Loading wind…" : query.isError ? "Wind unavailable" : reading?.label}
      </span>
      {flow && (
        <button
          type="button"
          aria-label={paused ? "Play wind animation" : "Pause wind animation"}
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg hover:bg-white/15 focus-visible:outline-2"
          onClick={() => setPaused(!paused)}
        >
          {paused ? (
            <Play aria-hidden className="size-4" />
          ) : (
            <Pause aria-hidden className="size-4" />
          )}
        </button>
      )}
    </div>
  )
}
