import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
} from "@tanstack/react-router"

import { DashboardShell } from "./shell"
import { Overview } from "./features/overview/Overview"
import { parseLayout } from "./features/weather/types"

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
  component: lazyRouteComponent(() => import("./App")),
})

const weatherRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/weather",
  validateSearch: (search: Record<string, unknown>) => ({ layout: parseLayout(search.layout) }),
  component: lazyRouteComponent(() => import("./features/weather/WeatherPage")),
})

const routeTree = rootRoute.addChildren([overviewRoute, energyRoute, weatherRoute])
export const router = createRouter({ routeTree })

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
