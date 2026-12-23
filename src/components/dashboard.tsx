import { Button } from "./ui/button"
import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { RefreshCcw, ArrowRight, type LucideIcon } from "lucide-react"
import { Skeleton } from "./ui/skeleton"

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex min-h-11 items-center justify-between gap-2 pl-12 md:pl-0">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {children}
    </header>
  )
}

function currentDate() {
  return new Date()
}
export function Updated({ value, timezone }: { value: string | null; timezone: string }) {
  if (!value || !Number.isFinite(Date.parse(value))) return null
  const date = new Date(value)
  const day = new Intl.DateTimeFormat("en-US", { timeZone: timezone, dateStyle: "short" })
  const today = day.format(date) === day.format(currentDate())
  const full = date.toLocaleString("en-US", {
    timeZone: timezone,
    dateStyle: "medium",
    timeStyle: "long",
  })
  return (
    <time
      dateTime={value}
      title={full}
      aria-label={`Updated ${full}`}
      className="text-xs tabular-nums text-muted-foreground"
    >
      Updated{" "}
      {date.toLocaleString("en-US", {
        timeZone: timezone,
        ...(!today && { month: "short", day: "numeric" }),
        hour: "numeric",
        minute: "2-digit",
      })}
    </time>
  )
}

export function OverviewSection({
  to,
  title,
  status,
  children,
}: {
  to: "/energy" | "/weather"
  title: string
  status?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-label={title} className="space-y-3">
      <Link
        to={to}
        className="group flex flex-wrap items-center gap-2 rounded-lg focus-visible:outline-2"
      >
        <h2 className="section-title">{title}</h2>
        <span className="ml-auto flex flex-wrap items-center gap-2">{status}</span>
        <ArrowRight
          aria-hidden
          className="size-4 text-muted-foreground group-hover:text-foreground"
        />
      </Link>
      {children}
    </section>
  )
}

export function Reading({ value, children }: { value: string; children?: ReactNode }) {
  const [number, ...unit] = value.replace(/%$/, " %").split(/\s+/)
  return (
    <span className="reading flex flex-wrap items-baseline gap-x-1 text-foreground">
      {number}{" "}
      {unit.length > 0 && (
        <span className="text-sm font-semibold tracking-normal">{unit.join(" ")}</span>
      )}
      {children}
    </span>
  )
}

export function Metric({
  label,
  icon: Icon,
  value,
  pending,
  color,
}: {
  label: string
  icon: LucideIcon
  value: string
  pending: boolean
  color: string
}) {
  return (
    <div className="station-card space-y-2">
      <h3 className="tile-label">
        <Icon aria-hidden className={`size-4 shrink-0 ${color}`} />
        {label}
      </h3>
      {pending ? <Skeleton className="h-8 w-3/4 bg-foreground/10" /> : <Reading value={value} />}
    </div>
  )
}

export function Refresh({
  label,
  busy,
  action,
}: {
  label: string
  busy: boolean
  action: () => void
}) {
  return (
    <Button
      variant="ghost"
      className="min-h-10"
      aria-label={label}
      onClick={action}
      disabled={busy}
    >
      <RefreshCcw className={busy ? "motion-safe:animate-spin" : ""} aria-hidden />
      <span className="hidden min-[360px]:inline">Refresh</span>
    </Button>
  )
}
