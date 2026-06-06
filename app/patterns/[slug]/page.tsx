import { redirect } from "next/navigation"

// A pattern is now a DSA competency; its page lives under the DSA track.
export default async function PatternDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  redirect(`/tracks/dsa?competency=${slug}`)
}
