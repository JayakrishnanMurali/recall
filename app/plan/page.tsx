import { redirect } from "next/navigation"

// The standalone Plan page was retired: Today already executes the plan, and the
// one high-value bit (reachability by goal date) now lives on Readiness. Plan is
// (re)generated from Settings. Keep the old URL working.
export default function PlanPage() {
  redirect("/readiness")
}
