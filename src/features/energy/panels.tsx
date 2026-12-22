import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { DatabaseIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import type { Snapshot } from "@/types"
import { ageLabel } from "./format"

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
        ))}
      </section>
      <section className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-[360px] w-full" />
        <Skeleton className="h-[360px] w-full" />
      </section>
    </div>
  )
}

export function FreshnessBadge({
  snapshot,
  refreshFailed = false,
}: {
  snapshot: Snapshot
  refreshFailed?: boolean
}) {
  if (snapshot.online === false) {
    return <Badge variant="destructive">Offline</Badge>
  }

  if (refreshFailed && !snapshot.stale) {
    return <Badge variant="outline">Last reported fresh</Badge>
  }

  return (
    <Badge variant={snapshot.stale ? "destructive" : "secondary"}>
      {snapshot.stale ? "Stale" : "Fresh"}: {ageLabel(snapshot.age_seconds)}
    </Badge>
  )
}

export function MetricCard({
  label,
  value,
  detail,
  badge,
  badgeVariant,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  badge: string
  badgeVariant: "default" | "secondary" | "destructive" | "outline"
  icon: LucideIcon
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
        <CardAction>
          <Badge variant={badgeVariant}>
            <Icon data-icon="inline-start" />
            {badge}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  )
}

export function ChartPanel({
  title,
  description,
  action,
  children,
}: {
  title: string
  description: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      <CardContent className="@container min-w-0">{children}</CardContent>
    </Card>
  )
}
export function ChartEmpty({ title, description }: { title: string; description: string }) {
  return (
    <Empty className="min-h-[260px] border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <DatabaseIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
