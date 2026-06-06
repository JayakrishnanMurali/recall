"use client"

import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { format, parseISO } from "date-fns"
import {
  Check,
  CircleAlert,
  Download,
  Loader2,
  CalendarDays,
} from "lucide-react"
import { toast } from "sonner"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  defaultSettings,
  useSettingsStore,
  type SolveLayoutPreset,
  type ValidationLlm,
} from "@/lib/stores/settings-store"
import { useSettingsSyncStatus } from "@/lib/stores/settings-sync-status"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"

/** The 11 target companies (PRD v3 §07). Static so settings is decoupled from
 * the companies API; the slugs match the seed. */
const TARGET_COMPANIES: { slug: string; name: string }[] = [
  { slug: "google", name: "Google" },
  { slug: "meta", name: "Meta" },
  { slug: "uber", name: "Uber" },
  { slug: "databricks", name: "Databricks" },
  { slug: "stripe", name: "Stripe" },
  { slug: "atlassian", name: "Atlassian" },
  { slug: "microsoft", name: "Microsoft" },
  { slug: "linkedin", name: "LinkedIn" },
  { slug: "adobe", name: "Adobe" },
  { slug: "razorpay", name: "Razorpay" },
  { slug: "phonepe", name: "PhonePe" },
]

/** The 11 tracks (PRD v3 §05). */
const TRACKS: { slug: string; name: string }[] = [
  { slug: "dsa", name: "Data Structures & Algorithms" },
  { slug: "javascript-internals", name: "JavaScript Internals" },
  { slug: "react-internals", name: "React Internals" },
  { slug: "browser-internals", name: "Browser Internals" },
  { slug: "frontend-performance", name: "Frontend Performance" },
  { slug: "frontend-system-design", name: "Frontend System Design" },
  { slug: "general-system-design", name: "General System Design" },
  { slug: "behavioral", name: "Behavioral" },
  { slug: "resume", name: "Resume" },
  { slug: "networking", name: "Networking" },
  { slug: "mock-interviews", name: "Mock Interviews" },
]

const TABS = [
  { value: "goal", label: "Goal & targets" },
  { value: "capacity", label: "Capacity" },
  { value: "tracks", label: "Tracks" },
  { value: "reviews", label: "Reviews" },
  { value: "editor", label: "Editor" },
  { value: "validation", label: "Validation" },
  { value: "leetcode", label: "LeetCode" },
  { value: "data", label: "Data" },
  { value: "danger", label: "Danger zone" },
] as const

/** The "Saving… / Saved" pill driven by the SettingsSync write-through. */
function SaveIndicator() {
  const status = useSettingsSyncStatus((state) => state.status)
  const map = {
    idle: { icon: Check, text: "Saved", className: "text-muted-foreground" },
    saving: { icon: Loader2, text: "Saving…", className: "text-muted-foreground" },
    saved: { icon: Check, text: "Saved", className: "text-primary" },
    error: { icon: CircleAlert, text: "Couldn't save", className: "text-destructive" },
  } as const
  const { icon: Icon, text, className } = map[status]
  return (
    <span className={cn("flex items-center gap-1.5 text-xs font-medium", className)}>
      <Icon className={cn("size-3.5", status === "saving" && "animate-spin")} aria-hidden />
      {text}
    </span>
  )
}

/** A label + optional hint paired with its control, on one line. */
function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="min-w-0">
        <Label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </Label>
        {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="flex w-56 shrink-0 items-center justify-end gap-3">{children}</div>
    </div>
  )
}

/** Panel heading + body card. Each tab renders one of these. */
function Panel({
  title,
  description,
  destructive,
  children,
}: {
  title: string
  description: string
  destructive?: boolean
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="mb-3">
        <h2
          className={cn(
            "text-base font-semibold tracking-tight",
            destructive && "text-destructive",
          )}
        >
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Card
        className={cn(
          "px-5 py-0",
          destructive
            ? "divide-y divide-destructive/20 bg-destructive/[0.04] ring-destructive/30"
            : "divide-y divide-border",
        )}
      >
        {children}
      </Card>
    </section>
  )
}

/** Goal-date picker (shadcn Popover + Calendar). Stores an ISO yyyy-MM-dd. */
function GoalDatePicker({
  value,
  onChange,
}: {
  value: string | null
  onChange: (next: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const selected = value ? parseISO(value) : undefined
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-start font-normal">
          <CalendarDays className="size-3.5" aria-hidden />
          {selected ? format(selected, "PPP") : <span className="text-muted-foreground">Pick a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          captionLayout="dropdown"
          onSelect={(date) => {
            onChange(date ? format(date, "yyyy-MM-dd") : null)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

export default function SettingsPage() {
  const store = useSettingsStore()
  const queryClient = useQueryClient()
  const leetcodeValid = useAuthStore((state) => state.leetcodeValid)
  const markExpired = useAuthStore((state) => state.markExpired)

  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  const settings = hydrated ? store : defaultSettings

  const [confirmSettings, setConfirmSettings] = useState(false)
  const [confirmProgress, setConfirmProgress] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [generating, setGenerating] = useState(false)

  async function handleResetProgress() {
    setResetting(true)
    try {
      const res = await fetch("/api/reset", { method: "POST" })
      if (!res.ok) throw new Error()
      // Also clear the locally-cached settings (zustand/localStorage), or goal,
      // targets, and capacity would reappear on reload and re-sync to the server.
      store.reset()
      // A fresh slate still needs a horizon — default the goal to 6 months out.
      const goal = new Date()
      goal.setMonth(goal.getMonth() + 6)
      store.update({ goalDate: goal.toISOString().slice(0, 10) })
      toast.success("Cleared everything. Starting fresh.")
      setConfirmProgress(false)
      setTimeout(() => window.location.assign("/"), 400)
    } catch {
      toast.error("Couldn't reset. Try again.")
      setResetting(false)
    }
  }

  function toggleTarget(slug: string) {
    const current = settings.targetCompanySlugs
    const next = current.includes(slug)
      ? current.filter((s) => s !== slug)
      : [...current, slug]
    store.update({ targetCompanySlugs: next })
  }

  function trackConfig(slug: string) {
    return settings.perTrackConfig[slug] ?? { enabled: true, emphasis: 1 }
  }
  function setTrackConfig(slug: string, patch: Partial<{ enabled: boolean; emphasis: number }>) {
    store.update({
      perTrackConfig: {
        ...settings.perTrackConfig,
        [slug]: { ...trackConfig(slug), ...patch },
      },
    })
  }

  async function handleGeneratePlan() {
    if (!settings.goalDate) {
      toast.error("Set a goal date first.")
      return
    }
    if (settings.targetCompanySlugs.length === 0) {
      toast.error("Pick at least one target company.")
      return
    }
    setGenerating(true)
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goalDate: settings.goalDate,
          targets: settings.targetCompanySlugs,
        }),
      })
      if (!res.ok) throw new Error()
      // The plan write updates plan_phases + companies.is_target + goal date, which
      // the plan/readiness/companies/session views all derive from — refresh them.
      await Promise.all(
        [["plan"], ["readiness"], ["companies"], ["company"], ["company-problems"], ["today-session"]].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey }),
        ),
      )
      toast.success("Plan generated. See it under Plan.")
    } catch {
      toast.error("Couldn't generate the plan. Try again.")
    } finally {
      setGenerating(false)
    }
  }

  return (
    <PageContainer
      title="Settings"
      description="Your goal, targets, capacity, and the engines behind the daily session."
    >
      <Tabs defaultValue="goal" orientation="vertical" className="items-start gap-8">
        <TabsList
          variant="line"
          className="sticky top-20 hidden w-48 shrink-0 lg:flex"
        >
          {TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className={cn(tab.value === "danger" && "data-active:text-destructive")}
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="min-w-0 max-w-2xl flex-1 pb-24">
          <div className="mb-4 flex h-5 items-center justify-end">
            {hydrated ? <SaveIndicator /> : null}
          </div>

          <TabsContent value="goal">
            <Panel
              title="Goal & targets"
              description="Your 6-month goal date and the companies you're aiming for. These drive the plan and company readiness."
            >
              <Field label="Goal date" hint="When you want to be interview-ready.">
                <GoalDatePicker
                  value={settings.goalDate}
                  onChange={(next) => store.update({ goalDate: next })}
                />
              </Field>
              <div className="py-4">
                <Label className="text-sm font-medium">Target companies</Label>
                <p className="mb-3 mt-0.5 text-xs text-muted-foreground">
                  Effort flows to whatever raises a target&apos;s offer probability fastest.
                </p>
                <div className="flex flex-wrap gap-2">
                  {TARGET_COMPANIES.map((company) => {
                    const selected = settings.targetCompanySlugs.includes(company.slug)
                    return (
                      <Button
                        key={company.slug}
                        type="button"
                        size="sm"
                        variant={selected ? "default" : "outline"}
                        onClick={() => toggleTarget(company.slug)}
                        className="rounded-full"
                      >
                        {company.name}
                      </Button>
                    )
                  })}
                </div>
              </div>
              <Field
                label="Generate plan"
                hint="Build the 6-month, 4-phase plan from your goal date and targets."
              >
                <Button size="sm" onClick={handleGeneratePlan} disabled={generating}>
                  {generating ? "Generating…" : "Generate plan"}
                </Button>
              </Field>
            </Panel>
          </TabsContent>

          <TabsContent value="capacity">
            <Panel
              title="Capacity"
              description="Minutes you can study per day. Tonight's session is sized to this, and changes apply right away unless you've already started today's session."
            >
              <Field label="Weekday minutes" hint="Mon–Fri available minutes.">
                <Slider
                  min={30}
                  max={180}
                  step={15}
                  value={[settings.capacityMinutes.weekday]}
                  onValueChange={([v]) =>
                    store.update({ capacityMinutes: { ...settings.capacityMinutes, weekday: v } })
                  }
                  className="flex-1"
                />
                <span className="w-12 text-right font-mono text-sm">
                  {settings.capacityMinutes.weekday}m
                </span>
              </Field>
              <Field label="Weekend minutes" hint="Sat–Sun. Long-form mocks and builds fit here.">
                <Slider
                  min={30}
                  max={360}
                  step={30}
                  value={[settings.capacityMinutes.weekend]}
                  onValueChange={([v]) =>
                    store.update({ capacityMinutes: { ...settings.capacityMinutes, weekend: v } })
                  }
                  className="flex-1"
                />
                <span className="w-12 text-right font-mono text-sm">
                  {settings.capacityMinutes.weekend}m
                </span>
              </Field>
            </Panel>
          </TabsContent>

          <TabsContent value="tracks">
            <Panel
              title="Tracks"
              description="Toggle a track off to drop it from tonight's session. The slider sets how hard effort leans toward it. Sessions update immediately, so regenerate the plan to reflect changes in its phases."
            >
              {TRACKS.map((track) => {
                const config = trackConfig(track.slug)
                return (
                  <Field key={track.slug} label={track.name}>
                    <Slider
                      min={0}
                      max={1}
                      step={0.1}
                      value={[config.emphasis]}
                      onValueChange={([v]) => setTrackConfig(track.slug, { emphasis: v })}
                      disabled={!config.enabled}
                      className="flex-1"
                    />
                    <span
                      className={cn(
                        "w-10 text-right font-mono text-sm",
                        !config.enabled && "text-muted-foreground/40",
                      )}
                    >
                      {Math.round(config.emphasis * 100)}%
                    </span>
                    <Switch
                      checked={config.enabled}
                      onCheckedChange={(c) => setTrackConfig(track.slug, { enabled: c })}
                    />
                  </Field>
                )
              })}
            </Panel>
          </TabsContent>

          <TabsContent value="reviews">
            <Panel title="Reviews" description="Spaced repetition with FSRS.">
              <Field label="Target retention" hint="How well you want to remember at review time.">
                <Slider
                  min={0.8}
                  max={0.97}
                  step={0.01}
                  value={[settings.targetRetention]}
                  onValueChange={([v]) => store.update({ targetRetention: v })}
                  className="flex-1"
                />
                <span className="w-10 text-right font-mono text-sm">
                  {Math.round(settings.targetRetention * 100)}%
                </span>
              </Field>
              <Field
                label="Auto-suggest recall grade"
                hint="Pre-fill the grade from your attempt signals."
              >
                <Switch
                  checked={settings.autoSuggestGrade}
                  onCheckedChange={(c) => store.update({ autoSuggestGrade: c })}
                />
              </Field>
            </Panel>
          </TabsContent>

          <TabsContent value="editor">
            <Panel title="Editor" description="Your Monaco preferences for the Solve workbench.">
              <Field label="Font size">
                <Slider
                  min={11}
                  max={20}
                  step={1}
                  value={[settings.editor.fontSize]}
                  onValueChange={([v]) => store.updateEditor({ fontSize: v })}
                  className="flex-1"
                />
                <span className="w-10 text-right font-mono text-sm">{settings.editor.fontSize}px</span>
              </Field>
              <Field label="Tab width">
                <Select
                  value={String(settings.editor.tabWidth)}
                  onValueChange={(v) => store.updateEditor({ tabWidth: Number(v) })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[2, 4, 8].map((w) => (
                      <SelectItem key={w} value={String(w)}>
                        {w} spaces
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Default layout" hint="Starting split for new Solve views.">
                <Select
                  value={settings.solveLayoutPreset}
                  onValueChange={(v) => store.update({ solveLayoutPreset: v as SolveLayoutPreset })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="split-vertical">Split vertical</SelectItem>
                    <SelectItem value="split-horizontal">Split horizontal</SelectItem>
                    <SelectItem value="editor-only">Answer only</SelectItem>
                    <SelectItem value="problem-only">Prompt only</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Vim mode" hint="Vim keybindings in the editor.">
                <Switch
                  checked={settings.editor.vimMode}
                  onCheckedChange={(c) => store.updateEditor({ vimMode: c })}
                />
              </Field>
              <Field label="Minimap">
                <Switch
                  checked={settings.editor.minimap}
                  onCheckedChange={(c) => store.updateEditor({ minimap: c })}
                />
              </Field>
              <Field label="Word wrap">
                <Switch
                  checked={settings.editor.wordWrap}
                  onCheckedChange={(c) => store.updateEditor({ wordWrap: c })}
                />
              </Field>
            </Panel>
          </TabsContent>

          <TabsContent value="validation">
            <Panel title="Validation" description="Where the clipboard prompts tell you to paste.">
              <Field label="Validation LLM" hint="Recall never calls an LLM directly. You paste into this one.">
                <Select
                  value={settings.validationLlm}
                  onValueChange={(v) => store.update({ validationLlm: v as ValidationLlm })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Claude">Claude</SelectItem>
                    <SelectItem value="ChatGPT">ChatGPT</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </Panel>
          </TabsContent>

          <TabsContent value="leetcode">
            <Panel title="LeetCode" description="The session cookie that powers run, submit, and sync.">
              <Field label="Connection">
                <span className="flex items-center gap-2 text-sm">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      leetcodeValid ? "bg-primary" : "bg-destructive",
                    )}
                  />
                  {leetcodeValid ? "Connected" : "Expired"}
                </span>
              </Field>
              <Field label="Re-authenticate" hint="Paste a fresh session + csrf cookie.">
                <Button variant="outline" size="sm" onClick={() => markExpired()}>
                  Open cookie dialog
                </Button>
              </Field>
            </Panel>
          </TabsContent>

          <TabsContent value="data">
            <Panel title="Data" description="Your progress lives in Supabase. Keep your own copy.">
              <Field
                label="Export progress"
                hint="Download attempts, cards, errors, sessions, and mocks as JSON."
              >
                <Button asChild variant="outline" size="sm">
                  <a href="/api/export" download="recall-export.json">
                    <Download className="size-3.5" aria-hidden /> Export JSON
                  </a>
                </Button>
              </Field>
            </Panel>
          </TabsContent>

          <TabsContent value="danger">
            <Panel
              title="Danger zone"
              description="Destructive actions. These can't be undone."
              destructive
            >
              <Field label="Reset settings" hint="Restore every setting to its default. Progress untouched.">
                <Button variant="outline" size="sm" onClick={() => setConfirmSettings(true)}>
                  Reset settings
                </Button>
              </Field>
              <Field
                label="Reset everything"
                hint="Full clean slate: attempts, mocks, reviews, your plan, and settings."
              >
                <Button variant="destructive" size="sm" onClick={() => setConfirmProgress(true)}>
                  Reset everything
                </Button>
              </Field>
            </Panel>
          </TabsContent>
        </div>
      </Tabs>

      <Dialog open={confirmSettings} onOpenChange={setConfirmSettings}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset settings?</DialogTitle>
            <DialogDescription>
              Every setting returns to its default. Your progress and stats are untouched.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmSettings(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                store.reset()
                setConfirmSettings(false)
                toast.success("Settings reset to defaults.")
              }}
            >
              Reset settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmProgress} onOpenChange={(open) => !resetting && setConfirmProgress(open)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset everything?</DialogTitle>
            <DialogDescription>
              A complete clean slate. This clears every attempt, mock, error, and session, your
              review schedule, your 6-month plan, and your settings (goal, targets, capacity). The
              competency catalog and your LeetCode connection stay. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmProgress(false)} disabled={resetting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleResetProgress} disabled={resetting}>
              {resetting ? "Resetting…" : "Yes, wipe everything"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
