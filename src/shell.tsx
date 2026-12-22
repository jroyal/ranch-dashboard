import { useLayoutEffect, useState } from "react"
import { Drawer } from "@base-ui/react/drawer"
import { Link, Outlet, useRouterState } from "@tanstack/react-router"
import { MapIcon, LayoutDashboard, Menu, X, Moon, Sun, Zap, Mountain, CloudSun } from "lucide-react"

import { Button } from "./components/ui/button"

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/energy", label: "Energy", icon: Zap },
  { to: "/weather", label: "Weather", icon: CloudSun },
  { to: "/map", label: "Map", icon: MapIcon },
] as const

function initialTheme() {
  const stored = localStorage.getItem("ranch-theme")
  return stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches
}

export function DashboardShell() {
  const fullMap = useRouterState({
    select: (state) => state.location.pathname.replace(/\/$/, "") === "/map",
  })
  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)")
    function closeOnDesktop() {
      if (desktop.matches) setOpen(false)
    }
    desktop.addEventListener("change", closeOnDesktop)
    return () => desktop.removeEventListener("change", closeOnDesktop)
  }, [])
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
    <div className={fullMap ? "h-dvh" : "min-h-screen md:grid md:grid-cols-[224px_minmax(0,1fr)]"}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3"
      >
        Skip to content
      </a>
      {!fullMap && (
        <aside className="sticky top-0 hidden h-screen flex-col gap-3 border-r bg-sidebar px-4 py-6 text-sidebar-foreground md:flex">
          <Navigation dark={dark} toggleTheme={toggleTheme} />
        </aside>
      )}
      <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="left">
        <Drawer.Trigger
          aria-label="Open navigation"
          className={`absolute top-4 left-3 z-20 grid size-11 place-items-center rounded-xl border bg-card text-foreground focus-visible:outline-2 ${fullMap ? "shadow-md" : "md:hidden"}`}
        >
          <Menu aria-hidden className="size-5" />
        </Drawer.Trigger>
        <Drawer.Portal>
          <Drawer.Backdrop className="fixed inset-0 z-40 bg-black/45 transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
          <Drawer.Viewport className="fixed inset-0 z-50">
            <Drawer.Popup className="ranch-drawer relative flex h-full w-[min(82vw,19rem)] flex-col gap-3 overflow-y-auto overscroll-contain bg-sidebar px-5 text-sidebar-foreground shadow-xl outline-none">
              <Drawer.Title className="sr-only">Ranch navigation</Drawer.Title>
              <Drawer.Close
                aria-label="Close navigation"
                className="absolute right-3 grid size-11 place-items-center rounded-xl hover:bg-sidebar-accent"
              >
                <X aria-hidden className="size-5" />
              </Drawer.Close>
              <Navigation dark={dark} toggleTheme={toggleTheme} onNavigate={() => setOpen(false)} />
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
      <main
        id="main-content"
        tabIndex={-1}
        className={
          fullMap
            ? "h-full focus:outline-none"
            : "mx-auto w-full min-w-0 max-w-7xl px-4 py-6 focus:outline-none sm:px-8 sm:py-9"
        }
      >
        <Outlet />
      </main>
    </div>
  )
}

function Navigation({
  dark,
  toggleTheme,
  onNavigate,
}: {
  dark: boolean
  toggleTheme: () => void
  onNavigate?: () => void
}) {
  return (
    <>
      <Link
        to="/"
        onClick={onNavigate}
        className="flex w-fit items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Mountain aria-hidden="true" className="size-5" />
        </span>
        <span className="flex flex-col">
          <span className="font-semibold tracking-tight">Ranch</span>
          <span className="text-xs text-muted-foreground">Administration</span>
        </span>
      </Link>
      <nav aria-label="Main navigation" className="mt-6 flex w-full flex-col gap-1">
        {links.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            onClick={onNavigate}
            to={to}
            activeOptions={{ exact: true }}
            className="flex min-h-12 md:min-h-10 min-w-0 items-center gap-3 rounded-lg px-3 font-medium md:text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-2 focus-visible:outline-ring"
            activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto border-t pt-4">
        <Button
          variant="ghost"
          onClick={toggleTheme}
          aria-label={dark ? "Use light theme" : "Use dark theme"}
          className="h-10 gap-3 w-full justify-start"
        >
          {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          <span>{dark ? "Light theme" : "Dark theme"}</span>
        </Button>
      </div>
    </>
  )
}
