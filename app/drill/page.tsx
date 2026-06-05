import { redirect } from "next/navigation"

// Drill merged into Practice (Blind drill tab). Keep the old URL working.
export default function DrillPage() {
  redirect("/practice")
}
