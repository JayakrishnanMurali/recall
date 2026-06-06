"use client"

import { AlertTriangle, BookOpen, Code2 } from "lucide-react"
import { Markdown } from "@/components/tracks/markdown"
import type { TrackLesson } from "@/lib/hooks/use-tracks"

/**
 * Renders a competency lesson (PRD v3 §05/§09) — the primary "build the schema"
 * surface for the mastery tracks (DSA template, JS/React/Browser internals
 * explanations). Three authored parts: the lesson body (markdown), an optional
 * template/skeleton (the DSA "blind template" or machine-coding starter), and
 * pitfalls. Template code is highlighted with Shiki (the shared emerald theme)
 * server-side and rendered here as themed HTML, matching the app's code style.
 */
export function LessonView({ lesson }: { lesson: TrackLesson }) {
  const hasBody = lesson.bodyMarkdown.trim().length > 0
  const hasTemplate = lesson.templateCode.trim().length > 0
  const hasPitfalls = lesson.pitfallsMarkdown.trim().length > 0

  if (!hasBody && !hasTemplate && !hasPitfalls) {
    return (
      <p className="text-sm text-muted-foreground">
        Lesson content for this competency is coming soon.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {hasBody ? (
        <section>
          <SectionLabel icon={<BookOpen className="size-3.5" aria-hidden />} text="Lesson" />
          <Markdown source={lesson.bodyMarkdown} />
        </section>
      ) : null}

      {hasTemplate ? (
        <section>
          <SectionLabel
            icon={<Code2 className="size-3.5" aria-hidden />}
            text="Template"
          />
          {lesson.templateHtml ? (
            <div
              className="recall-code overflow-hidden rounded-lg border border-border bg-[#0c0f0e] text-[12.5px] leading-[1.7]"
              dangerouslySetInnerHTML={{ __html: lesson.templateHtml }}
            />
          ) : (
            <pre className="recall-code overflow-x-auto rounded-lg border border-border bg-[#0c0f0e] px-4 py-3 font-mono text-[12.5px] leading-[1.7] text-[var(--code-foreground,#d6e6df)]">
              <code>{lesson.templateCode}</code>
            </pre>
          )}
        </section>
      ) : null}

      {hasPitfalls ? (
        <section>
          <SectionLabel
            icon={<AlertTriangle className="size-3.5 text-warning" aria-hidden />}
            text="Pitfalls"
          />
          <Markdown source={lesson.pitfallsMarkdown} />
        </section>
      ) : null}
    </div>
  )
}

function SectionLabel({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
      {icon}
      {text}
    </p>
  )
}
