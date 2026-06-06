import { TrackDetail } from "@/components/tracks/track-detail"

/**
 * One track: header (readiness ring + competency list) → modules accordion →
 * competencies (lesson, knowledge units, exercises, stories). Params are async
 * Promises in this Next.js, so we await before handing the slug to the client
 * detail component (which owns the data + readiness hooks + ?competency expand).
 */
export default async function TrackPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <TrackDetail slug={slug} />
}
