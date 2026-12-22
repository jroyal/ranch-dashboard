import { useQuery } from "@tanstack/react-query"
import { loadDashboardData } from "@/api"

const fiveMinutes = 5 * 60 * 1000

export function useEnergyDashboard() {
  return useQuery({
    queryKey: ["energy", "dashboard"],
    queryFn: ({ signal }) => loadDashboardData(signal),
    staleTime: fiveMinutes,
    refetchInterval: fiveMinutes,
    retry: 1,
  })
}
