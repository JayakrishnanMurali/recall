import type { SeedCompetency, SeedResource } from "../shape"

/**
 * Merges curated "Go deeper" resources (keyed by competency slug) into each
 * competency's lesson, without touching the inline lesson authoring. Used by the
 * frontend/design/behavioral seed files so resources live in a single verified
 * map per track area instead of scattered across every lesson literal.
 */
export function attachResources(
  competencies: SeedCompetency[],
  resourceMap: Record<string, SeedResource[]>,
): SeedCompetency[] {
  return competencies.map((competency) =>
    competency.lesson && resourceMap[competency.slug]?.length
      ? { ...competency, lesson: { ...competency.lesson, resources: resourceMap[competency.slug] } }
      : competency,
  )
}
