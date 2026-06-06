import { redirect } from "next/navigation"
// Stats → the v3 Readiness dashboard (PRD v3 §10).
export default function StatsPage() {
  redirect("/readiness")
}
