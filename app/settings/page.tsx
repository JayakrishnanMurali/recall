"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { PageContainer } from "@/components/page-container"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  defaultSettings,
  useSettingsStore,
  type SolveLayoutPreset,
  type ValidationLlm,
} from "@/lib/stores/settings-store"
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

const SECTIONS = [
  { id: "goal", label: "Goal & targets" },
  { id: "capacity", label: "Capacity" },
  { id: "tracks", label: "Tracks" },
  { id: "reviews", label: "Reviews" },
  { id: "struggle", label: "Struggle gates" },
  { id: "editor", label: "Editor" },
  { id: "leetcode", label: "LeetCode" },
  { id: "general", label: "General" },
  { id: "data", label: "Data" },
  { id: "danger", label: "Danger zone" },
] as const

function useActiveSection() {
  const [active, setActive] = useState<string>(SECTIONS[0].id)
  useEffect(() => {
    const onScroll = () => {
      const threshold = 130
      let current: string = SECTIONS[0].id
      for (const section of SECTIONS) {
        const el = document.getElementById(section.id)
        if (el && el.getBoundingClientRect().top <= threshold) current = section.id
      }
      const scroller = document.scrollingElement ?? document.documentElement
      if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 8) {
        current = SECTIONS[SECTIONS.length - 1].id
      }
      setActive(current)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])
  return active
}

function Section({
  id,
  title,
  description,
  destructive,
  children,
}: {
  id: string
  title: string
  description: string
  destructive?: boolean
  children: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="mb-3">
        <h2 className={cn("text-base font-semibold tracking-tight", destructive && "text-destructive")}>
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

function Row({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="min-w-0">
        <Label className="text-sm font-medium">{label}</Label>
        {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="flex w-56 shrink-0 items-center justify-end gap-3">{children}</div>
    </div>
  )
}

export default function SettingsPage() {
  const store = useSettingsStore()
  const leetcodeValid = useAuthStore((state) => state.leetcodeValid)
  const markExpired = useAuthStore((state) => state.markExpired)
  const activeSection = useActiveSection()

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
      toast.success("Progress wiped. Starting fresh.")
      setConfirmProgress(false)
      setTimeout(() => window.location.assign("/"), 600)
    } catch {
      toast.error("Couldn't reset progress. Try again.")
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
      <div className="flex gap-10">
        <nav className="sticky top-20 hidden h-fit w-44 shrink-0 lg:block">
          <ul className="space-y-1">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className={cn(
                    "block rounded-md px-3 py-1.5 text-sm transition-colors",
                    activeSection === section.id
                      ? "bg-accent font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                    section.id === "danger" && activeSection === section.id && "text-destructive",
                  )}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 max-w-2xl flex-1 space-y-10 pb-24">
          <Section
            id="goal"
            title="Goal & targets"
            description="Your 6-month goal date and the companies you're aiming for. These drive the plan and company readiness."
          >
            <Row label="Goal date" hint="When you want to be interview-ready.">
              <Input
                type="date"
                value={settings.goalDate ?? ""}
                onChange={(event) => store.update({ goalDate: event.target.value || null })}
                className="w-full font-mono text-sm"
              />
            </Row>
            <div className="py-4">
              <Label className="text-sm font-medium">Target companies</Label>
              <p className="mb-3 mt-0.5 text-xs text-muted-foreground">
                Effort flows to whatever raises a target&apos;s offer probability fastest.
              </p>
              <div className="flex flex-wrap gap-2">
                {TARGET_COMPANIES.map((company) => {
                  const selected = settings.targetCompanySlugs.includes(company.slug)
                  return (
                    <button
                      key={company.slug}
                      type="button"
                      onClick={() => toggleTarget(company.slug)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors",
                        selected
                          ? "border-primary/50 bg-primary/15 text-primary"
                          : "border-border text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {company.name}
                    </button>
                  )
                })}
              </div>
            </div>
            <Row
              label="Generate plan"
              hint="Build the 6-month, 4-phase plan from your goal date and targets."
            >
              <Button size="sm" onClick={handleGeneratePlan} disabled={generating}>
                {generating ? "Generating…" : "Generate plan"}
              </Button>
            </Row>
          </Section>

          <Section
            id="capacity"
            title="Capacity"
            description="Minutes you can study per day. Tonight's session is sized to this."
          >
            <Row label="Weekday minutes" hint="Mon–Fri available minutes.">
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
            </Row>
            <Row label="Weekend minutes" hint="Sat–Sun — long-form mocks and builds fit here.">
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
            </Row>
          </Section>

          <Section
            id="tracks"
            title="Tracks"
            description="Which of the eleven tracks are active and how much to emphasise each."
          >
            {TRACKS.map((track) => {
              const config = trackConfig(track.slug)
              return (
                <Row key={track.slug} label={track.name}>
                  <Slider
                    min={0}
                    max={1}
                    step={0.1}
                    value={[config.emphasis]}
                    onValueChange={([v]) => setTrackConfig(track.slug, { emphasis: v })}
                    disabled={!config.enabled}
                    className="flex-1"
                  />
                  <Switch
                    checked={config.enabled}
                    onCheckedChange={(c) => setTrackConfig(track.slug, { enabled: c })}
                  />
                </Row>
              )
            })}
          </Section>

          <Section id="reviews" title="Reviews" description="Spaced repetition with FSRS.">
            <Row label="Target retention" hint="How well you want to remember at review time.">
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
            </Row>
            <Row label="Auto-suggest recall grade" hint="Pre-fill the grade from your attempt signals.">
              <Switch
                checked={settings.autoSuggestGrade}
                onCheckedChange={(c) => store.update({ autoSuggestGrade: c })}
              />
            </Row>
          </Section>

          <Section id="struggle" title="Struggle gates" description="Active minutes before a nudge unlocks, by difficulty.">
            {(["easy", "medium", "hard"] as const).map((level) => (
              <Row key={level} label={`${level[0].toUpperCase()}${level.slice(1)} budget`}>
                <Slider
                  min={5}
                  max={90}
                  step={5}
                  value={[settings.gateBudgetsMinutes[level]]}
                  onValueChange={([v]) =>
                    store.update({ gateBudgetsMinutes: { ...settings.gateBudgetsMinutes, [level]: v } })
                  }
                  className="flex-1"
                />
                <span className="w-12 text-right font-mono text-sm">
                  {settings.gateBudgetsMinutes[level]}m
                </span>
              </Row>
            ))}
          </Section>

          <Section id="editor" title="Editor" description="Your Monaco preferences for the Solve workbench.">
            <Row label="Font size">
              <Slider
                min={11}
                max={20}
                step={1}
                value={[settings.editor.fontSize]}
                onValueChange={([v]) => store.updateEditor({ fontSize: v })}
                className="flex-1"
              />
              <span className="w-10 text-right font-mono text-sm">{settings.editor.fontSize}px</span>
            </Row>
            <Row label="Tab width">
              <Select value={String(settings.editor.tabWidth)} onValueChange={(v) => store.updateEditor({ tabWidth: Number(v) })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[2, 4, 8].map((w) => <SelectItem key={w} value={String(w)}>{w} spaces</SelectItem>)}
                </SelectContent>
              </Select>
            </Row>
            <Row label="Layout preset" hint="Default split for the Solve view.">
              <Select value={settings.solveLayoutPreset} onValueChange={(v) => store.update({ solveLayoutPreset: v as SolveLayoutPreset })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="split-vertical">Split vertical</SelectItem>
                  <SelectItem value="split-horizontal">Split horizontal</SelectItem>
                  <SelectItem value="editor-only">Editor only</SelectItem>
                  <SelectItem value="problem-only">Problem only</SelectItem>
                </SelectContent>
              </Select>
            </Row>
            <Row label="Vim mode" hint="Vim keybindings in the editor.">
              <Switch checked={settings.editor.vimMode} onCheckedChange={(c) => store.updateEditor({ vimMode: c })} />
            </Row>
            <Row label="Minimap">
              <Switch checked={settings.editor.minimap} onCheckedChange={(c) => store.updateEditor({ minimap: c })} />
            </Row>
            <Row label="Word wrap">
              <Switch checked={settings.editor.wordWrap} onCheckedChange={(c) => store.updateEditor({ wordWrap: c })} />
            </Row>
          </Section>

          <Section id="leetcode" title="LeetCode" description="The session cookie that powers run, submit, and sync.">
            <Row label="Connection">
              <span className="flex items-center gap-2 text-sm">
                <span className={cn("size-2 rounded-full", leetcodeValid ? "bg-primary" : "bg-destructive")} />
                {leetcodeValid ? "Connected" : "Expired"}
              </span>
            </Row>
            <Row label="Re-authenticate" hint="Paste a fresh session + csrf cookie.">
              <Button variant="outline" size="sm" onClick={() => markExpired()}>Open cookie dialog</Button>
            </Row>
          </Section>

          <Section id="general" title="General" description="Validation preferences.">
            <Row label="Validation LLM" hint="Where the clipboard prompts tell you to paste.">
              <Select value={settings.validationLlm} onValueChange={(v) => store.update({ validationLlm: v as ValidationLlm })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Claude">Claude</SelectItem>
                  <SelectItem value="ChatGPT">ChatGPT</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </Row>
          </Section>

          <Section id="data" title="Data" description="Your progress lives in Supabase — keep your own copy.">
            <Row label="Export progress" hint="Download attempts, cards, errors, sessions, and mocks as JSON.">
              <Button asChild variant="outline" size="sm">
                <a href="/api/export" download="recall-export.json">
                  Export JSON
                </a>
              </Button>
            </Row>
          </Section>

          <Section id="danger" title="Danger zone" description="Destructive actions. These can't be undone." destructive>
            <Row label="Reset settings" hint="Restore every setting above to its default.">
              <Button variant="outline" size="sm" onClick={() => setConfirmSettings(true)}>
                Reset settings
              </Button>
            </Row>
            <Row label="Reset progress" hint="Wipe all attempts, cards, errors, and sessions; reset every card's schedule.">
              <Button variant="destructive" size="sm" onClick={() => setConfirmProgress(true)}>
                Reset progress
              </Button>
            </Row>
          </Section>
        </div>
      </div>

      <Dialog open={confirmSettings} onOpenChange={setConfirmSettings}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset settings?</DialogTitle>
            <DialogDescription>
              Every setting returns to its default. Your progress and stats are untouched.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmSettings(false)}>Cancel</Button>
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
            <DialogTitle>Reset all progress?</DialogTitle>
            <DialogDescription>
              This wipes every attempt, error, and session, and resets every review card&apos;s
              schedule. The competency graph and your LeetCode connection stay. This can&apos;t be
              undone.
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
