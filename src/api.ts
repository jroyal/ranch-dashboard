import type { DashboardData } from "./types"

const API_BASE_URL = normalizedBaseUrl(import.meta.env.VITE_API_BASE_URL ?? "/api")

function normalizedBaseUrl(value: string): string {
  const trimmed = value.trim()
  if (!trimmed || trimmed === "/") {
    return ""
  }
  return trimmed.replace(/\/+$/, "")
}

function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  return `${API_BASE_URL}${normalizedPath}`
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path), { headers: { Accept: "application/json" } })
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`${apiUrl(path)} returned ${response.status}: ${text}`)
  }
  return response.json() as Promise<T>
}

export async function loadDashboardData(): Promise<DashboardData> {
  return getJson<DashboardData>("dashboard")
}
