import { CloudRain, Droplets, Thermometer, Wind } from "lucide-react"
import { Metric, OverviewSection } from "@/components/dashboard"
import { Button } from "@/components/ui/button"
import { useWeather } from "./useWeather"
import { measurement } from "./format"
import { StationTime } from "./StationTime"

const metrics = [
  ["Temperature", "air_temperature_c", Thermometer, "text-orange-600 dark:text-orange-300"],
  ["Humidity", "relative_humidity_pct", Droplets, "text-cyan-700 dark:text-cyan-300"],
  ["Wind", "wind_speed_mps", Wind, "text-indigo-600 dark:text-indigo-300"],
  ["Rain today", "rain_day_mm", CloudRain, "text-sky-600 dark:text-sky-300"],
] as const
export function WeatherOverview() {
  const query = useWeather()
  const observation = query.data?.observation
  return (
    <OverviewSection
      to="/weather"
      title="Weather"
      status={
        query.data && (
          <StationTime observation={query.data.observation} timezone={query.data.timezone} />
        )
      }
    >
      {query.isError && (
        <div role="alert" className="flex items-center justify-between gap-2 text-sm">
          {observation ? "Weather refresh failed." : "Weather readings unavailable."}
          <Button variant="outline" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </div>
      )}
      {(observation || query.isPending) && (
        <div aria-busy={query.isPending} className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {metrics.map(([label, key, icon, color]) => (
            <Metric
              key={key}
              label={label}
              value={observation ? measurement(observation, key) : "—"}
              icon={icon}
              color={color}
              pending={query.isPending}
            />
          ))}
        </div>
      )}
    </OverviewSection>
  )
}
