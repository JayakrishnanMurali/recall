import { redirect } from "next/navigation"
// Patterns are now the DSA track's competencies (PRD v3 §05).
export default function PatternsPage() {
  redirect("/tracks/dsa")
}
