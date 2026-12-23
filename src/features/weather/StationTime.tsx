import { Updated } from "@/components/dashboard"
import type { Observation } from "./types"
export function StationTime({
  observation,
  timezone,
}: {
  observation: Observation
  timezone: string
}) {
  return (
    <span className="flex flex-wrap items-center justify-end gap-2 text-xs">
      {observation.status !== "ok" && (
        <span className="text-destructive">
          {observation.status === "stale" ? "Stale data" : "Readings unavailable"}
        </span>
      )}
      <Updated value={observation.received_at ?? observation.observed_at} timezone={timezone} />
    </span>
  )
}
