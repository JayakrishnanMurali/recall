"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarCheck,
  Layers,
  Shapes,
  RefreshCw,
  Dumbbell,
  Gauge,
  Settings,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"

const navItems = [
  { title: "Today", href: "/", icon: CalendarCheck },
  { title: "Review", href: "/review", icon: RefreshCw },
  { title: "Practice", href: "/practice", icon: Dumbbell },
  { title: "Patterns", href: "/patterns", icon: Shapes },
  { title: "Browse", href: "/sheets", icon: Layers },
  { title: "Stats", href: "/stats", icon: Gauge },
  { title: "Settings", href: "/settings", icon: Settings },
] as const

// Flashcard authoring lives under Review ("Manage cards"), not the sidebar —
// it's a low-frequency task and we keep the rail focused.

// The rest of the FAANG loop (System Design, Behavioral) is hidden for now —
// scope undecided. To re-enable, restore the "Interview loop" SidebarGroup below
// and re-add the Network / MessagesSquare / SidebarGroupLabel imports.
// const comingSoonItems = [
//   { title: "System Design", href: "/system-design", icon: Network },
//   { title: "Behavioral", href: "/behavioral", icon: MessagesSquare },
// ] as const

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function AppSidebar() {
  const pathname = usePathname()
  const leetcodeValid = useAuthStore((state) => state.leetcodeValid)

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary/15 text-sm font-bold text-primary">
            R
          </span>
          <span className="text-[15px] font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
            Recall
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const active = isActive(pathname, item.href)
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                      <Link href={item.href}>
                        <item.icon
                          className={cn(active && "text-primary")}
                          aria-hidden
                        />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Interview loop (System Design, Behavioral) — hidden for now.
        <SidebarGroup>
          <SidebarGroupLabel>Interview loop</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {comingSoonItems.map((item) => {
                const active = isActive(pathname, item.href)
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={`${item.title} · soon`}>
                      <Link href={item.href}>
                        <item.icon className={cn(active && "text-primary")} aria-hidden />
                        <span>{item.title}</span>
                        <span className="ml-auto rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-muted-foreground group-data-[collapsible=icon]:hidden">
                          soon
                        </span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        */}
      </SidebarContent>

      <SidebarFooter className="px-3 py-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={cn(
              "size-2 rounded-full",
              leetcodeValid ? "bg-primary" : "bg-destructive",
            )}
            aria-hidden
          />
          <span className="group-data-[collapsible=icon]:hidden">
            {leetcodeValid ? "live" : "session expired"}
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
