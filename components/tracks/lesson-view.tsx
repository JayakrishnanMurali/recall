"use client"

import {
  AlertTriangle,
  BookOpen,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  PlayCircle,
  Network,
  ScrollText,
} from "lucide-react"
import { Markdown } from "@/components/tracks/markdown"
import type { LessonResource, TrackLesson } from "@/lib/hooks/use-tracks"

/**
 * Renders a competency lesson (PRD v3 §05/§09) — the primary "build the schema"
 * surface for the mastery tracks (DSA template, JS/React/Browser internals
 * explanations). Three authored parts: the lesson body (markdown), an optional
 * template/skeleton (the DSA "blind template" or machine-coding starter), and
 * pitfalls. Template code is highlighted with Shiki (the shared emerald theme)
 * server-side and rendered here as themed HTML, matching the app's code style.
 */
const resourceMeta: Record<
  LessonResource["kind"],
  { icon: React.ReactNode; tone: string }
> = {
  video: { icon: <PlayCircle className="size-3.5" aria-hidden />, tone: "text-destructive" },
  visualization: { icon: <Network className="size-3.5" aria-hidden />, tone: "text-info" },
  article: { icon: <FileText className="size-3.5" aria-hidden />, tone: "text-primary" },
  docs: { icon: <BookOpen className="size-3.5" aria-hidden />, tone: "text-primary" },
  editorial: { icon: <GraduationCap className="size-3.5" aria-hidden />, tone: "text-warning" },
  paper: { icon: <ScrollText className="size-3.5" aria-hidden />, tone: "text-info" },
}

export function LessonView({ lesson }: { lesson: TrackLesson }) {
  const hasBody = lesson.bodyMarkdown.trim().length > 0
  const hasTemplate = lesson.templateCode.trim().length > 0
  const hasPitfalls = lesson.pitfallsMarkdown.trim().length > 0
  const resources = lesson.resources ?? []

  if (!hasBody && !hasTemplate && !hasPitfalls && resources.length === 0) {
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

      {resources.length > 0 ? (
        <section>
          <SectionLabel
            icon={<GraduationCap className="size-3.5 text-primary" aria-hidden />}
            text="Go deeper"
          />
          <div className="space-y-1">
            {resources.map((resource) => {
              const meta = resourceMeta[resource.kind]
              return (
                <a
                  key={resource.url}
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 transition-colors hover:border-border-strong"
                >
                  <span className={meta.tone}>{meta.icon}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">{resource.label}</span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {resource.kind}
                  </span>
                  <ExternalLink
                    className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden
                  />
                </a>
              )
            })}
          </div>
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
