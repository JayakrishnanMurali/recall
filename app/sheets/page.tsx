import { redirect } from "next/navigation"
// Sheets are retired by the competency graph; DSA problems live under the track.
export default function SheetsPage() {
  redirect("/tracks/dsa")
}
