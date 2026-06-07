"use client";

import { useEffect, useState } from "react";
import { KeyRound, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { signOut } from "@/app/login/actions";

/** Current user's email, a passkey-enroll button, and sign-out. */
export function SidebarUser() {
  const [email, setEmail] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    void supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  async function addPasskey() {
    setEnrolling(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.registerPasskey();
      if (error) toast.error(error.message || "Couldn't add a passkey.");
      else toast.success("Passkey added. You can use it to sign in next time.");
    } catch {
      toast.error("Passkey registration was cancelled or isn't available here.");
    } finally {
      setEnrolling(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <span
        className="min-w-0 flex-1 truncate text-xs text-muted-foreground group-data-[collapsible=icon]:hidden"
        title={email ?? undefined}
      >
        {email ?? "Signed in"}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7 text-muted-foreground hover:text-foreground"
        title="Add a passkey"
        onClick={addPasskey}
        disabled={enrolling}
      >
        <KeyRound className="size-3.5" aria-hidden />
        <span className="sr-only">Add a passkey</span>
      </Button>
      <form action={signOut}>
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
    </div>
  );
}
