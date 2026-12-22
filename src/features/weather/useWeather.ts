import { useQuery } from "@tanstack/react-query"
import { getJson } from "@/api"
import type { WeatherData } from "./types"

export function useWeather() {
  return useQuery({
    queryKey: ["weather"],
    queryFn: ({ signal }) => getJson<WeatherData>("weather", signal),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    retry: 1,
  })
}
