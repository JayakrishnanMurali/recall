import { redirect } from "next/navigation"

// Errors moved into the Stats page (Errors tab). Keep the old URL working.
export default function ErrorsPage() {
  redirect("/stats")
}
