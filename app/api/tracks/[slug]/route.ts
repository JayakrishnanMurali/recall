import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { highlightCode } from "@/lib/theme/shiki"

/**
 * GET /api/tracks/[slug] — one track expanded into its full tree: modules →
 * competencies → (lesson, knowledge-unit count, exercises, stories). The Tracks
 * detail page renders this as accordion modules with per-competency lessons,
 * review links, and exercise links to /solve/<slug>. Per-competency mastery and
 * the track readiness ring come from useReadiness; this is the static catalog.
 *
 * Dynamic route params are async Promises in this Next.js — await them.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const supabase = await createSupabaseServerClient()

  const { data: track } = await supabase
    .from("tracks")
    .select("id, slug, name, kind, blurb, position")
    .eq("slug", slug)
    .maybeSingle()

  if (!track) {
    return NextResponse.json({ error: "TRACK_NOT_FOUND" }, { status: 404 })
  }

  const [{ data: modules }, { data: competencies }] = await Promise.all([
    supabase
      .from("modules")
      .select("id, slug, name, phase, position")
      .eq("track_id", track.id)
      .order("position"),
    supabase
      .from("competencies")
      .select("id, module_id, slug, name, description, min_evidence, weight, position")
      .eq("track_id", track.id)
      .order("position"),
  ])

  const competencyIds = (competencies ?? []).map((c) => c.id)

  // Pull the per-competency children in batched queries (one round trip each)
  // rather than N+1.
  const [{ data: lessons }, { data: units }, { data: exercises }, { data: stories }] =
    await Promise.all([
      supabase
        .from("lessons")
        .select("competency_id, body_md, template_code, pitfalls_md, resources")
        .in("competency_id", competencyIds.length ? competencyIds : ["__none__"]),
      supabase
        .from("knowledge_units")
        .select("id, competency_id, type")
        .in("competency_id", competencyIds.length ? competencyIds : ["__none__"]),
      supabase
        .from("exercises")
        .select("id, competency_id, kind, slug, title, difficulty, est_minutes, topic_tags")
        .in("competency_id", competencyIds.length ? competencyIds : ["__none__"]),
      supabase
        .from("stories")
        .select("id, competency_id, title, themes, situation, task, action, result, updated_at")
        .in("competency_id", competencyIds.length ? competencyIds : ["__none__"]),
    ])

  const lessonByCompetency = new Map((lessons ?? []).map((l) => [l.competency_id, l]))

  // Pre-highlight template code with Shiki (the shared emerald theme) server-side,
  // so the client lesson view renders themed code matching the app — no plain
  // <pre>, no client-side Shiki bundle.
  const templateHtmlByCompetency = new Map<string, string>()
  await Promise.all(
    (lessons ?? [])
      .filter((l) => (l.template_code ?? "").trim().length > 0)
      .map(async (l) => {
        try {
          templateHtmlByCompetency.set(
            l.competency_id,
            await highlightCode(l.template_code, "javascript"),
          )
        } catch {
          // fall back to the raw template (lesson view renders a plain frame)
        }
      }),
  )

  const unitCountByCompetency = (units ?? []).reduce<Record<string, number>>((acc, u) => {
    acc[u.competency_id] = (acc[u.competency_id] ?? 0) + 1
    return acc
  }, {})

  const exercisesByCompetency = (exercises ?? []).reduce<Record<string, typeof exercises>>(
    (acc, ex) => {
      ;(acc[ex.competency_id] ??= []).push(ex)
      return acc
    },
    {},
  )

  const storiesByCompetency = (stories ?? []).reduce<Record<string, typeof stories>>(
    (acc, story) => {
      if (!story.competency_id) return acc
      ;(acc[story.competency_id] ??= []).push(story)
      return acc
    },
    {},
  )

  const competencyPayloads = (competencies ?? []).map((competency) => {
    const lesson = lessonByCompetency.get(competency.id)
    return {
      slug: competency.slug,
      moduleSlug:
        (modules ?? []).find((m) => m.id === competency.module_id)?.slug ?? null,
      name: competency.name,
      description: competency.description,
      minEvidence: competency.min_evidence,
      weight: Number(competency.weight),
      position: competency.position,
      unitCount: unitCountByCompetency[competency.id] ?? 0,
      lesson: lesson
        ? {
            bodyMarkdown: lesson.body_md,
            templateCode: lesson.template_code,
            templateHtml: templateHtmlByCompetency.get(competency.id) ?? null,
            pitfallsMarkdown: lesson.pitfalls_md,
            resources: Array.isArray(lesson.resources) ? lesson.resources : [],
          }
        : null,
      exercises: (exercisesByCompetency[competency.id] ?? []).map((ex) => ({
        id: ex.id,
        kind: ex.kind,
        slug: ex.slug,
        title: ex.title,
        difficulty: ex.difficulty,
        estimateMinutes: ex.est_minutes,
        topicTags: ex.topic_tags ?? [],
      })),
      stories: (storiesByCompetency[competency.id] ?? []).map((story) => ({
        id: story.id,
        title: story.title,
        themes: story.themes ?? [],
        situation: story.situation,
        task: story.task,
        action: story.action,
        result: story.result,
        updatedAt: story.updated_at,
      })),
    }
  })

  const modulePayloads = (modules ?? []).map((module) => ({
    slug: module.slug,
    name: module.name,
    phase: module.phase,
    position: module.position,
    competencies: competencyPayloads.filter((c) => c.moduleSlug === module.slug),
  }))

  // Competencies with no module (rare) still need a home so they aren't dropped.
  const orphanCompetencies = competencyPayloads.filter((c) => c.moduleSlug === null)

  return NextResponse.json({
    track: {
      slug: track.slug,
      name: track.name,
      kind: track.kind,
      blurb: track.blurb,
    },
    modules: modulePayloads,
    orphanCompetencies,
    competencyCount: competencyPayloads.length,
  })
}
