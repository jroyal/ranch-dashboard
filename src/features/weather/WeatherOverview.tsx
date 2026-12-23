import { Link } from "@tanstack/react-router"
import { ArrowRight, CloudRain, CloudSun, Droplets, Wind } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card"
import { useWeather } from "./useWeather"
import { measurement, stationStatusLine } from "./format"

export function WeatherOverview() {
  const query = useWeather()
  const observation = query.data?.observation
  return (
    <section aria-labelledby="weather-overview-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="weather-overview-heading" className="text-xl font-semibold">
          Weather
        </h2>
        <Link to="/weather" className={buttonVariants({ variant: "outline", size: "lg" })}>
          Weather dashboard <ArrowRight aria-hidden />
        </Link>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Ecowitt ranch station</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {observation && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: "Temperature", key: "air_temperature_c", icon: CloudSun },
                { label: "Humidity", key: "relative_humidity_pct", icon: Droplets },
                { label: "Rain today", key: "rain_day_mm", icon: CloudRain },
                { label: "Wind", key: "wind_speed_mps", icon: Wind },
              ].map(({ label, key, icon: Icon }) => (
                <div key={key} className="rounded-lg border p-3">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Icon aria-hidden className="size-4" />
                    {label}
                  </div>
                  <p className="mt-1 text-xl font-semibold tabular-nums">
                    {measurement(observation, key)}
                  </p>
                </div>
              ))}
            </div>
          )}
          {query.isPending && (
            <p role="status" className="text-sm text-muted-foreground">
              Loading weather data…
            </p>
          )}
          {query.isError && (
            <p role="alert" className="text-sm text-muted-foreground">
              {observation
                ? "Weather refresh failed. Showing last available data."
                : "Weather data unavailable."}
            </p>
          )}
          {observation && query.data && (
            <p className="text-xs text-muted-foreground">
              {stationStatusLine(observation, query.data.timezone)}
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
