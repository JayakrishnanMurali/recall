import { redirect } from "next/navigation"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { loadWorkbenchExercise } from "@/lib/exercise/load"
import { MockRunner, type MockQuestion } from "@/components/mock/mock-runner"
import type { MockType } from "@/lib/types"

const MINUTES: Record<MockType, number> = {
  coding: 45,
  "fe-design": 45,
  "sys-design": 45,
  behavioral: 30,
}

/**
 * /mocks/[id]/run — the full-screen mock runner. Loads the mock's frozen question
 * plan (outcome.plan), resolves each into a workbench exercise, and hands them to
 * the client runner. Redirects out if the mock is missing, already logged, or has
 * no questions.
 */
export default async function MockRunPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createSupabaseServerClient()

  const { data: mock } = await supabase
    .from("mocks")
    .select("id, type, scheduled_at, outcome")
    .eq("id", id)
    .maybeSingle()
  if (!mock) redirect("/mocks")

  const outcome = mock.outcome as
    | { plan?: { slug: string }[]; verdict?: string; minutes?: number }
    | null
  if (outcome?.verdict) redirect("/mocks") // already finished + logged
  const plan = outcome?.plan ?? []
  if (plan.length === 0) redirect("/mocks")

  const questions: MockQuestion[] = await Promise.all(
    plan.map((item) => loadWorkbenchExercise(supabase, item.slug)),
  )

  return (
    <MockRunner
      mockId={mock.id}
      type={mock.type as MockType}
      scheduledAt={mock.scheduled_at ?? new Date().toISOString()}
      minutes={outcome?.minutes ?? MINUTES[mock.type as MockType] ?? 45}
      questions={questions}
    />
  )
}
