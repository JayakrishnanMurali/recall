"use client"

import { useEffect, useState } from "react"
import { LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import { signOut } from "@/app/login/actions"

/** Current user's email + a sign-out button, shown in the sidebar footer. */
export function SidebarUser() {
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createSupabaseBrowserClient()
    void supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null))
  }, [])

  return (
    <form action={signOut} className="flex items-center gap-2">
      <span
        className="min-w-0 flex-1 truncate text-xs text-muted-foreground group-data-[collapsible=icon]:hidden"
        title={email ?? undefined}
      >
        {email ?? "Signed in"}
      </span>
      <Button
        type="submit"
        variant="ghost"
        size="icon"
        className="size-7 text-muted-foreground hover:text-foreground"
        title="Sign out"
      >
        <LogOut className="size-3.5" aria-hidden />
        <span className="sr-only">Sign out</span>
      </Button>
    </form>
  )
}
