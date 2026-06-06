"use client"

import { Flame, Gauge } from "lucide-react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { useTodaySession } from "@/lib/hooks/use-today-session"
import { useReadiness } from "@/lib/hooks/use-readiness"

/**
 * App topbar (PRD v3 §10/§11): sidebar trigger + the trust pills. Overall
 * readiness is the headline metric so it leads; streak and unaided % follow.
 * Fed live; sticky so content scrolls beneath it without layout shift.
 */
export function Topbar() {
  const { data } = useTodaySession()
  const { data: readiness } = useReadiness()
  const streak = data?.streak ?? 0
  const unaidedPercent = readiness?.unaidedPercent ?? data?.unaidedPercent ?? 100
  const overall = readiness?.overall ?? null

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-sm">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="h-5" />
      <div className="ml-auto flex items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs">
          <Gauge className="size-3.5 text-primary" aria-hidden />
          <span className="text-muted-foreground">readiness</span>
          <span className="font-medium text-foreground">{overall ?? "–"}</span>
        </span>
        <span className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs">
          <Flame className="size-3.5 text-primary" aria-hidden />
          <span className="font-medium text-foreground">{streak}</span>
        </span>
        <span className="rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
          unaided <span className="font-medium text-foreground">{unaidedPercent}%</span>
        </span>
      </div>
    </header>
  )
}
