import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
} from "@tanstack/react-router"

import { DashboardShell } from "./shell"
import { Overview } from "./features/overview/Overview"

const rootRoute = createRootRoute({
  component: DashboardShell,
})
const overviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Overview,
})
const energyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/energy",
  validateSearch: (params: Record<string, unknown>): { tab?: "history" | "quality" | "unusual" } =>
    params.tab === "history" || params.tab === "quality" || params.tab === "unusual"
      ? { tab: params.tab }
      : { tab: undefined },
  component: lazyRouteComponent(() => import("./App")),
})

const weatherRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/weather",
  validateSearch: (params: Record<string, unknown>): { source?: "nws" | "open_meteo" } =>
    params.source === "nws" || params.source === "open_meteo"
      ? { source: params.source }
      : { source: undefined },
  component: lazyRouteComponent(() => import("./features/weather/WeatherPage")),
})

const mapRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/map",
  validateSearch: (
    params: Record<string, unknown>
  ): {
    photo?: "aerial"
    relief?: "ground" | "surface"
    opacity?: number
    boundary?: boolean
    pins?: boolean
    wind?: boolean
  } => ({
    photo: params.photo === "aerial" ? "aerial" : undefined,
    relief: params.relief === "ground" || params.relief === "surface" ? params.relief : undefined,
    opacity:
      typeof params.opacity === "number"
        ? Math.min(100, Math.max(0, Math.round(params.opacity)))
        : undefined,
    boundary: params.boundary === true || undefined,
    wind: params.wind === true || undefined,
    pins: params.pins === false ? false : undefined,
  }),
  component: lazyRouteComponent(() => import("./features/map/MapPage")),
})

const routeTree = rootRoute.addChildren([overviewRoute, energyRoute, weatherRoute, mapRoute])
export const router = createRouter({ routeTree })

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
