"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarCheck,
  Layers,
  Shapes,
  RefreshCw,
  Dumbbell,
  TimerReset,
  BarChart3,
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

const navItems = [
  { title: "Today", href: "/", icon: CalendarCheck },
  { title: "Sheets", href: "/sheets", icon: Layers },
  { title: "Patterns", href: "/patterns", icon: Shapes },
  { title: "Review", href: "/review", icon: RefreshCw },
  { title: "Drill", href: "/drill", icon: Dumbbell },
  { title: "Mock", href: "/mock", icon: TimerReset },
  { title: "Stats", href: "/stats", icon: BarChart3 },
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
