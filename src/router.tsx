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
  component: lazyRouteComponent(() => import("./App")),
})

const routeTree = rootRoute.addChildren([overviewRoute, energyRoute])
export const router = createRouter({ routeTree })

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
