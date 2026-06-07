"use client"

import { usePathname } from "next/navigation"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "./app-sidebar"
import { Topbar } from "./topbar"
import { useZenStore } from "@/lib/stores/zen-store"

/**
 * The Linear-style app shell: persistent left rail + sticky topbar + scrollable
 * content. In zen mode (PRD §12) the rail and topbar are hidden for focus.
 *
 * The tree SHAPE stays constant across zen toggles (we only omit the rail/topbar
 * nodes) so `children` never remounts — remounting would re-fire mount effects
 * and instantly flip zen back off.
 */
export function RecallShell({ children }: { children: React.ReactNode }) {
  const zen = useZenStore((state) => state.zen)
  const pathname = usePathname()

  // Auth routes (login / magic-link callback) render full-screen, no app chrome.
  if (pathname === "/login" || pathname.startsWith("/auth")) {
    return <>{children}</>
  }

  return (
    <SidebarProvider>
      {!zen && <AppSidebar />}
      <SidebarInset>
        {!zen && <Topbar />}
        <main className="flex-1">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
