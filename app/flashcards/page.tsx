import { redirect } from "next/navigation"
// Flashcards are now typed knowledge units, authored under their track.
export default function FlashcardsPage() {
  redirect("/review")
}
