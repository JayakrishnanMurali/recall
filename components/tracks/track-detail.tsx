"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, BookOpen, ChevronDown, Layers } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { MasteryRing } from "@/components/patterns/mastery-ring"
import { Button } from "@/components/ui/button"
import { LessonView } from "@/components/tracks/lesson-view"
import { ReviewDialog } from "@/components/review/review-dialog"
import { StoryBank } from "@/components/behavioral/story-bank"
import {
  useTrack,
  type TrackCompetency,
  type TrackModule,
} from "@/lib/hooks/use-tracks"
import { useReadiness } from "@/lib/hooks/use-readiness"
import type { CompetencyMastery } from "@/lib/types"
import { cn } from "@/lib/utils"

const phaseLabel: Record<string, string> = {
  foundations: "Foundations",
  intermediate: "Intermediate",
  advanced: "Advanced",
  execution: "Execution",
}

export function TrackDetail({ slug }: { slug: string }) {
  const searchParams = useSearchParams()
  const focusCompetency = searchParams.get("competency")

  const { data, isLoading, isError } = useTrack(slug)
  const { data: readiness } = useReadiness()

  const masteryBySlug = useMemo(() => {
    const map = new Map<string, CompetencyMastery>()
    for (const competency of readiness?.competencies ?? []) {
      map.set(competency.competencySlug, competency)
    }
    return map
  }, [readiness])

  const trackScore = Math.round(readiness?.perTrack?.[slug] ?? 0)
  const isBehavioral = slug === "behavioral"

  // Every competency across the track (for the header list + behavioral bank).
  const allCompetencies = useMemo(() => {
    if (!data) return [] as TrackCompetency[]
    return [...data.modules.flatMap((m) => m.competencies), ...data.orphanCompetencies]
  }, [data])

  // Which module/competency should be open by default — derived from the data +
  // the ?competency=<slug> deep-link (Today "learn" items and the old /patterns
  // redirects land here). Computed during render (no setState-in-effect); user
  // toggles then override via the controlled state below.
  const defaults = useMemo(() => {
    if (!data) return { modules: [] as string[], competency: focusCompetency }
    const owningModule = focusCompetency
      ? data.modules.find((m) => m.competencies.some((c) => c.slug === focusCompetency))
      : undefined
    const initialModule = owningModule?.slug ?? data.modules[0]?.slug
    return {
      modules: initialModule ? [initialModule] : [],
      competency: focusCompetency,
    }
  }, [data, focusCompetency])

  // Controlled open state, seeded from `defaults`. Keying these on the derived
  // value lets defaults flow in once data/focus resolve without an effect.
  const [openModulesOverride, setOpenModulesOverride] = useState<string[] | null>(null)
  const [openCompetencyTouched, setOpenCompetencyTouched] = useState(false)
  const [openCompetencyOverride, setOpenCompetencyOverride] = useState<string | null>(null)

  const openModules = openModulesOverride ?? defaults.modules
  const openCompetency = openCompetencyTouched ? openCompetencyOverride : defaults.competency

  const setOpenModules = (next: string[]) => setOpenModulesOverride(next)
  const setOpenCompetency = (updater: (prev: string | null) => string | null) => {
    setOpenCompetencyTouched(true)
    setOpenCompetencyOverride((prev) =>
      updater(openCompetencyTouched ? prev : defaults.competency),
    )
  }

  const competencyRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // Scroll the deep-linked competency into view once it's rendered — a genuine
  // DOM side effect (not state synchronisation).
  useEffect(() => {
    if (!focusCompetency || !data) return
    const timer = setTimeout(() => {
      competencyRefs.current[focusCompetency]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      })
    }, 250)
    return () => clearTimeout(timer)
  }, [focusCompetency, data])

  if (isError) {
    return (
      <PageContainer title="Track not found" description="This track doesn't exist.">
        <Button asChild variant="outline" size="sm">
          <Link href="/tracks">
            <ArrowLeft className="size-3.5" aria-hidden /> All tracks
          </Link>
        </Button>
      </PageContainer>
    )
  }

  const title = data?.track.name ?? "Track"
  const blurb = data?.track.blurb ?? ""

  return (
    <PageContainer
      title={title}
      description={blurb}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/tracks">
            <ArrowLeft className="size-3.5" aria-hidden /> All tracks
          </Link>
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Header: readiness ring + competency roll-up */}
        <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-border bg-card px-5 py-4 ring-1 ring-foreground/10">
          <MasteryRing value={trackScore} size={72} />
          <div className="flex flex-wrap gap-8">
            <HeaderStat label="Track readiness" value={`${trackScore}`} accent />
            <HeaderStat
              label="Competencies"
              value={`${data?.competencyCount ?? allCompetencies.length}`}
            />
            <HeaderStat
              label="Interview-ready"
              value={`${
                allCompetencies.filter((c) => masteryBySlug.get(c.slug)?.ready).length
              }`}
              sub={`of ${allCompetencies.length}`}
            />
          </div>
        </div>

        {/* Behavioral track gets the story bank up top. */}
        {isBehavioral && data ? (
          <StoryBank competencies={allCompetencies} />
        ) : null}

        {/* Modules → competencies */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-14 animate-pulse rounded-xl border border-border bg-card ring-1 ring-foreground/10"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {(data?.modules ?? []).map((module) => (
              <ModuleBlock
                key={module.slug}
                module={module}
                open={openModules.includes(module.slug)}
                onOpenChange={(next) =>
                  setOpenModules(
                    next
                      ? Array.from(new Set([...openModules, module.slug]))
                      : openModules.filter((s) => s !== module.slug),
                  )
                }
                masteryBySlug={masteryBySlug}
                openCompetency={openCompetency}
                setOpenCompetency={setOpenCompetency}
                competencyRefs={competencyRefs}
                showStories={!isBehavioral}
              />
            ))}

            {data && data.orphanCompetencies.length > 0 ? (
              <div className="space-y-2 rounded-xl border border-border bg-card p-2 ring-1 ring-foreground/10">
                {data.orphanCompetencies.map((competency) => (
                  <CompetencyRow
                    key={competency.slug}
                    competency={competency}
                    mastery={masteryBySlug.get(competency.slug)}
                    open={openCompetency === competency.slug}
                    onToggle={() =>
                      setOpenCompetency((prev) =>
                        prev === competency.slug ? null : competency.slug,
                      )
                    }
                    registerRef={(element) => {
                      competencyRefs.current[competency.slug] = element
                    }}
                    showStories={!isBehavioral}
                  />
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </PageContainer>
  )
}

function ModuleBlock({
  module,
  open,
  onOpenChange,
  masteryBySlug,
  openCompetency,
  setOpenCompetency,
  competencyRefs,
  showStories,
}: {
  module: TrackModule
  open: boolean
  onOpenChange: (open: boolean) => void
  masteryBySlug: Map<string, CompetencyMastery>
  openCompetency: string | null
  setOpenCompetency: (updater: (prev: string | null) => string | null) => void
  competencyRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>
  showStories: boolean
}) {
  const readyInModule = module.competencies.filter(
    (c) => masteryBySlug.get(c.slug)?.ready,
  ).length

  // A plain disclosure (not a Radix Accordion): the competency rows inside expand
  // dynamically, and Radix's height-animated, overflow-hidden content clips that
  // growth (it measures height at module-open time). Conditional render grows
  // naturally — no clipping.
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card ring-1 ring-foreground/10">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/30"
      >
        <span className="flex items-center gap-2">
          <Layers className="size-4 text-muted-foreground" aria-hidden />
          <span className="font-medium">{module.name}</span>
          <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            {phaseLabel[module.phase] ?? module.phase}
          </span>
        </span>
        <span className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-muted-foreground">
            {readyInModule}/{module.competencies.length} ready
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </span>
      </button>
      {open ? (
        <div className="space-y-2 px-2 pb-2">
          {module.competencies.map((competency) => (
            <CompetencyRow
              key={competency.slug}
              competency={competency}
              mastery={masteryBySlug.get(competency.slug)}
              open={openCompetency === competency.slug}
              onToggle={() =>
                setOpenCompetency((prev) =>
                  prev === competency.slug ? null : competency.slug,
                )
              }
              registerRef={(element) => {
                competencyRefs.current[competency.slug] = element
              }}
              showStories={showStories}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

const difficultyTone: Record<string, string> = {
  Easy: "text-primary",
  Medium: "text-warning",
  Hard: "text-destructive",
}

function CompetencyRow({
  competency,
  mastery,
  open,
  onToggle,
  registerRef,
  showStories,
}: {
  competency: TrackCompetency
  mastery: CompetencyMastery | undefined
  open: boolean
  onToggle: () => void
  registerRef: (element: HTMLDivElement | null) => void
  showStories: boolean
}) {
  const score = Math.round(mastery?.mastery ?? 0)
  const evidenceCount = mastery?.evidenceCount ?? 0
  const ready = mastery?.ready ?? false

  return (
    <div
      ref={registerRef}
      className={cn(
        "scroll-mt-24 rounded-lg border bg-elevated transition-colors",
        open ? "border-primary/30" : "border-border",
      )}
    >
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
        aria-expanded={open}
      >
        <MasteryRing value={score} size={40} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-medium">{competency.name}</span>
            {ready ? (
              <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                interview-ready
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {competency.description}
          </span>
        </span>
        <span className="shrink-0 text-right font-mono text-[10px] text-muted-foreground">
          <span className="block">
            {evidenceCount}/{competency.minEvidence} evidence
          </span>
        </span>
      </button>

      {open ? (
        <div className="space-y-4 border-t border-border px-3 py-3">
          {competency.lesson ? <LessonView lesson={competency.lesson} /> : null}

          {/* Knowledge units → review in place (modal, no navigation away) */}
          {competency.unitCount > 0 ? (
            <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <BookOpen className="size-3.5 text-primary" aria-hidden />
                {competency.unitCount} knowledge{" "}
                {competency.unitCount === 1 ? "unit" : "units"} on FSRS cards
              </span>
              <ReviewDialog
                competencySlug={competency.slug}
                competencyName={competency.name}
                unitCount={competency.unitCount}
              />
            </div>
          ) : null}

          {/* Exercises */}
          {competency.exercises.length > 0 ? (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Exercises
              </p>
              <div className="space-y-1">
                {competency.exercises.map((exercise) => (
                  <Link
                    key={exercise.id}
                    href={`/solve/${exercise.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 transition-colors hover:border-border-strong"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm">{exercise.title}</span>
                    <span className="flex shrink-0 items-center gap-3 font-mono text-[10px] text-muted-foreground">
                      {exercise.difficulty ? (
                        <span className={difficultyTone[exercise.difficulty]}>
                          {exercise.difficulty}
                        </span>
                      ) : (
                        <span className="capitalize">{exercise.kind}</span>
                      )}
                      <span>{exercise.estimateMinutes}m</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {/* Stories (non-behavioral fallback; behavioral uses the StoryBank above) */}
          {showStories && competency.stories.length > 0 ? (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Stories
              </p>
              {competency.stories.map((story) => (
                <p
                  key={story.id}
                  className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
                >
                  {story.title}
                </p>
              ))}
            </div>
          ) : null}

          {competency.unitCount === 0 &&
          competency.exercises.length === 0 &&
          !competency.lesson ? (
            <p className="text-xs text-muted-foreground">
              No content seeded for this competency yet.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function HeaderStat({
  label,
  value,
  sub,
  accent,
}: {
  label: string
  value: string
  sub?: string
  accent?: boolean
}) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 flex items-baseline gap-1">
        <span
          className={cn("text-2xl font-semibold tracking-tight", accent && "text-primary")}
        >
          {value}
        </span>
        {sub ? <span className="text-xs text-muted-foreground">{sub}</span> : null}
      </p>
    </div>
  )
}
