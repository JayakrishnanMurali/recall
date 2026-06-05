import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, ArrowLeft, Braces, Gauge, Target, Zap } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CodeBlock } from "@/components/code-block"
import { MasteryRing } from "@/components/patterns/mastery-ring"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { computeMastery } from "@/lib/stats/mastery"

export const dynamic = "force-dynamic"

const FLASH_ICON: Record<string, typeof Braces> = {
  trigger: Target,
  template: Braces,
  complexity: Gauge,
  pitfall: AlertTriangle,
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </h2>
  )
}

export default async function PatternDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = createSupabaseServiceClient()

  const { data: pattern } = await supabase
    .from("patterns")
    .select("id, name, slug, lesson_md, template_code, trigger, time_cx, space_cx")
    .eq("slug", slug)
    .maybeSingle()
  if (!pattern) notFound()

  const [snapshot, { data: archetypes }, { data: flashcards }, { data: pitfallErrors }] =
    await Promise.all([
      computeMastery(supabase),
      supabase.from("problems").select("lc_slug, title").eq("primary_pattern_id", pattern.id),
      supabase.from("flashcards").select("id, type").eq("pattern_id", pattern.id),
      supabase
        .from("errors")
        .select("detail, problems!inner(primary_pattern_id)")
        .eq("problems.primary_pattern_id", pattern.id)
        .not("detail", "is", null)
        .order("created_at", { ascending: false })
        .limit(5),
    ])

  const mastery = snapshot.bySlug.get(slug)
  const flashcardList = flashcards ?? []
  const flashcardIds = flashcardList.map((f) => f.id)
  let dueFlashcards = 0
  if (flashcardIds.length > 0) {
    const { data: fcCards } = await supabase
      .from("cards")
      .select("due_at")
      .eq("ref_type", "flashcard")
      .in("ref_id", flashcardIds)
      .lte("due_at", new Date().toISOString())
    dueFlashcards = fcCards?.length ?? 0
  }
  const pitfalls = [
    ...new Set((pitfallErrors ?? []).map((e) => e.detail).filter((d): d is string => Boolean(d))),
  ]

  return (
    <PageContainer
      title={pattern.name}
      actions={
        <Button asChild variant="ghost" size="sm">
          <Link href="/patterns">
            <ArrowLeft className="size-4" aria-hidden /> Patterns
          </Link>
        </Button>
      }
    >
      {/* Hero */}
      <Card className="mb-6">
        <CardContent className="flex items-center gap-5 py-5">
          <MasteryRing value={mastery?.mastery ?? 0} size={72} />
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              {mastery?.ready ? (
                <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primary">
                  interview-ready
                </span>
              ) : (
                <span className="text-sm font-medium">mastery {mastery?.mastery ?? 0}</span>
              )}
              <span className="text-sm text-muted-foreground">· {mastery?.solved ?? 0} solved</span>
            </div>
            <p className="font-mono text-xs text-muted-foreground">
              {pattern.time_cx} time · {pattern.space_cx} space
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-8 lg:col-span-2">
          <section>
            <SectionLabel>Lesson</SectionLabel>
            <p className="leading-relaxed text-foreground/90">{pattern.lesson_md}</p>
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-l-[3px] border-border border-l-primary bg-primary/[0.06] px-4 py-3">
              <Target className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wide text-primary">
                  Recall trigger
                </p>
                <p className="mt-1 text-sm text-foreground/90">{pattern.trigger}</p>
              </div>
            </div>
          </section>

          <section>
            <SectionLabel>Template</SectionLabel>
            <CodeBlock code={pattern.template_code} />
          </section>

          <section>
            <SectionLabel>Archetypes</SectionLabel>
            <div className="flex flex-wrap gap-2">
              {(archetypes ?? []).map((problem) => (
                <Button key={problem.lc_slug} asChild variant="outline" size="sm" className="font-normal">
                  <Link href={`/solve/${problem.lc_slug}`}>{problem.title}</Link>
                </Button>
              ))}
              {(archetypes ?? []).length === 0 ? (
                <span className="text-sm text-muted-foreground">No problems mapped yet.</span>
              ) : null}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Pitfalls */}
          <Card className="py-0">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <AlertTriangle className="size-4 text-warning" aria-hidden />
              <span className="text-sm font-medium">Pitfalls</span>
              <span className="ml-auto text-[11px] text-muted-foreground">from your errors</span>
            </div>
            <div className="px-4 py-3">
              {pitfalls.length > 0 ? (
                <ul className="space-y-2.5">
                  {pitfalls.map((pitfall, index) => (
                    <li key={index} className="flex gap-2.5 text-sm leading-relaxed text-foreground/85">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warning" />
                      {pitfall}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No mistakes logged yet. They accumulate as you solve.
                </p>
              )}
            </div>
          </Card>

          {/* Flashcards */}
          <Card className="py-0">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <Zap className="size-4 text-info" aria-hidden />
              <span className="text-sm font-medium">Flashcards</span>
              <span className="ml-auto text-[11px] text-muted-foreground">
                {flashcardList.length} card{flashcardList.length === 1 ? "" : "s"}
                {dueFlashcards > 0 ? ` · ${dueFlashcards} due` : ""}
              </span>
            </div>
            <div className="space-y-3 px-4 py-3">
              {flashcardList.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {flashcardList.map((flashcard) => {
                    const Icon = FLASH_ICON[flashcard.type] ?? Braces
                    return (
                      <span
                        key={flashcard.id}
                        className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground"
                      >
                        <Icon className="size-3 text-info" aria-hidden />
                        {flashcard.type}
                      </span>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No flashcards for this pattern yet.</p>
              )}

              {dueFlashcards > 0 ? (
                <Button asChild variant="outline" size="sm" className="w-full text-primary">
                  <Link href="/review">Review {dueFlashcards} due</Link>
                </Button>
              ) : flashcardList.length > 0 ? (
                <p className="text-[11px] text-muted-foreground">All caught up on this pattern.</p>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
