"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { BookMarked, Clock, Pencil, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StarEditor } from "@/components/behavioral/star-editor"
import type { TrackCompetency, TrackStory } from "@/lib/hooks/use-tracks"
import { cn } from "@/lib/utils"

interface BankStory extends TrackStory {
  competencySlug: string
  competencyName: string
  /** A behavioral exercise on the same competency, if one exists (→ /solve). */
  practiceSlug: string | null
}

/**
 * STAR story bank for the Behavioral track (PRD v3 §05 track 7, §09). Browse
 * authored stories tagged by theme; an empty story (no situation/action yet) is
 * flagged so the user knows to fill it in. "Practice" deep-links to the
 * behavioral solve workbench (where the actual STAR submission + clipboard
 * story-grader live, owned by the solve agent) when a behavioral exercise
 * exists; otherwise the inline editor lets you draft the STAR fields. Stories
 * also ride the unified FSRS queue as type='story' units — the recall hint
 * nudges you toward /review.
 */
export function StoryBank({ competencies }: { competencies: TrackCompetency[] }) {
  const stories = useMemo<BankStory[]>(() => {
    return competencies.flatMap((competency) => {
      const practice =
        competency.exercises.find((ex) => ex.kind === "behavioral")?.slug ?? null
      return competency.stories.map((story) => ({
        ...story,
        competencySlug: competency.slug,
        competencyName: competency.name,
        practiceSlug: practice,
      }))
    })
  }, [competencies])

  const allThemes = useMemo(() => {
    const set = new Set<string>()
    for (const story of stories) for (const theme of story.themes) set.add(theme)
    return Array.from(set).sort()
  }, [stories])

  const [activeTheme, setActiveTheme] = useState<string | null>(null)
  const [editing, setEditing] = useState<BankStory | null>(null)

  const shown = activeTheme
    ? stories.filter((story) => story.themes.includes(activeTheme))
    : stories

  if (stories.length === 0) return null

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-5 ring-1 ring-foreground/10">
      <div className="flex items-center gap-2">
        <BookMarked className="size-4 text-primary" aria-hidden />
        <h2 className="text-sm font-semibold">Story bank</h2>
        <span className="font-mono text-[11px] text-muted-foreground">
          {stories.length} {stories.length === 1 ? "story" : "stories"}
        </span>
      </div>

      {/* Theme filter */}
      {allThemes.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <ThemeChip
            label="All"
            active={activeTheme === null}
            onClick={() => setActiveTheme(null)}
          />
          {allThemes.map((theme) => (
            <ThemeChip
              key={theme}
              label={theme}
              active={activeTheme === theme}
              onClick={() => setActiveTheme((prev) => (prev === theme ? null : theme))}
            />
          ))}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((story) => (
          <StoryCard key={story.id} story={story} onEdit={() => setEditing(story)} />
        ))}
      </div>

      {editing ? (
        <StarEditor
          story={editing}
          competencyName={editing.competencyName}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </section>
  )
}

function StoryCard({ story, onEdit }: { story: BankStory; onEdit: () => void }) {
  const isDrafted =
    [story.situation, story.task, story.action, story.result].some(
      (field) => field.trim().length > 0,
    )

  return (
    <div className="flex flex-col rounded-xl border border-border bg-elevated p-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium leading-snug">{story.title}</h3>
        <span className="font-mono text-[10px] text-muted-foreground">
          {story.competencyName}
        </span>
      </div>

      {story.themes.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {story.themes.map((theme) => (
            <span
              key={theme}
              className="flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground"
            >
              <Tag className="size-2.5" aria-hidden />
              {theme}
            </span>
          ))}
        </div>
      ) : null}

      <p className="mt-2 flex-1 text-xs text-muted-foreground">
        {isDrafted ? (
          <span className="line-clamp-2">{story.situation || story.action}</span>
        ) : (
          <span className="italic">
            Not drafted yet — fill in the STAR fields to make it interview-ready.
          </span>
        )}
      </p>

      <div className="mt-3 flex items-center justify-between border-t border-border pt-2">
        <span className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
          <Clock className="size-3" aria-hidden />
          due for recall
        </span>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={onEdit}>
            <Pencil className="size-3" aria-hidden /> {isDrafted ? "Edit" : "Draft"}
          </Button>
          {story.practiceSlug ? (
            <Button asChild size="sm" variant="outline" className="h-7 text-xs">
              <Link href={`/solve/${story.practiceSlug}`}>Practice</Link>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function ThemeChip({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-xs capitalize transition-colors",
        active
          ? "border-primary/50 bg-primary/10 text-primary"
          : "border-border bg-card text-muted-foreground hover:border-border-strong",
      )}
    >
      {label}
    </button>
  )
}
