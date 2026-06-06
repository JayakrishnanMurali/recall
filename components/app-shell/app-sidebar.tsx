"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarCheck,
  CalendarRange,
  Layers,
  RefreshCw,
  Timer,
  Building2,
  Gauge,
  Bug,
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

// v3 rail (PRD v3 §05/§11): the daily loop, the plan, the tracks, and the
// honest readouts. Tracks (incl. DSA, behavioral, internals) live under /tracks;
// mock authoring + companies are first-class.
const navItems = [
  { title: "Today", href: "/", icon: CalendarCheck },
  { title: "Plan", href: "/plan", icon: CalendarRange },
  { title: "Tracks", href: "/tracks", icon: Layers },
  { title: "Review", href: "/review", icon: RefreshCw },
  { title: "Mocks", href: "/mocks", icon: Timer },
  { title: "Companies", href: "/companies", icon: Building2 },
  { title: "Readiness", href: "/readiness", icon: Gauge },
  { title: "Errors", href: "/errors", icon: Bug },
  { title: "Settings", href: "/settings", icon: Settings },
] as const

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
