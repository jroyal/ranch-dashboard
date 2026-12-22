import { useLayoutEffect, useState } from "react"
import { Link, Outlet } from "@tanstack/react-router"
import { LayoutDashboard, Moon, Sun, Zap, Mountain, CloudSun } from "lucide-react"

import { Button } from "./components/ui/button"

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/energy", label: "Energy", icon: Zap },
  { to: "/weather", label: "Weather", icon: CloudSun },
] as const

function initialTheme() {
  const stored = localStorage.getItem("ranch-theme")
  return stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches
}

export function DashboardShell() {
  const [dark, setDark] = useState(initialTheme)
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
    document.documentElement.style.colorScheme = dark ? "dark" : "light"
  }, [dark])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    localStorage.setItem("ranch-theme", next ? "dark" : "light")
  }

  return (
    <div className="min-h-screen md:grid md:grid-cols-[224px_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b bg-sidebar px-4 py-3 text-sidebar-foreground md:h-screen md:flex-col md:items-stretch md:border-r md:border-b-0 md:px-4 md:py-6">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Mountain aria-hidden="true" className="size-5" />
          </span>
          <span className="flex flex-col">
            <span className="font-semibold tracking-tight">Ranch</span>
            <span className="text-xs text-muted-foreground">Administration</span>
          </span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="order-last flex w-full gap-1 md:order-none md:mt-6 md:flex-col"
        >
          {links.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="flex min-h-10 min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1.5 text-xs font-medium sm:gap-3 sm:px-3 sm:text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-2 focus-visible:outline-ring"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto md:mt-auto md:ml-0 md:border-t md:pt-4">
          <Button
            variant="ghost"
            onClick={toggleTheme}
            aria-label={dark ? "Use light theme" : "Use dark theme"}
            className="h-10 gap-3 md:w-full md:justify-start"
          >
            {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            <span className="hidden md:inline">{dark ? "Light theme" : "Dark theme"}</span>
          </Button>
        </div>
      </aside>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 focus:outline-none sm:px-8 sm:py-9"
      >
        <Outlet />
      </main>
    </div>
  )
}
