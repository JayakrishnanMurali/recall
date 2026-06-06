import { redirect } from "next/navigation"

// The standalone companies index duplicated the Readiness "Company readiness"
// list, whose tiles already link to each company's detail (loop, weighted gaps,
// Execution mode). Drop the redundant index; keep /companies/[slug]. Redirect the
// old URL so bookmarks still work.
export default function CompaniesPage() {
  redirect("/readiness")
}
