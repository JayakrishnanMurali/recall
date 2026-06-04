"use client"

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "./app-sidebar"
import { Topbar } from "./topbar"
import { useZenStore } from "@/lib/stores/zen-store"

/**
 * The Linear-style app shell: persistent left rail + sticky topbar + scrollable
 * content. In zen mode (PRD §12) the rail and topbar are hidden for focus.
 */
export function RecallShell({ children }: { children: React.ReactNode }) {
  const zen = useZenStore((state) => state.zen)

  if (zen) {
    return <div className="h-svh">{children}</div>
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Topbar />
        <main className="flex-1">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
