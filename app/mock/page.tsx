import { redirect } from "next/navigation"

// Mock merged into Practice (Mock interview tab). Keep the old URL working.
export default function MockPage() {
  redirect("/practice")
}
