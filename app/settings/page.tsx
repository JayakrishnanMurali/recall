"use client"

import { useEffect, useState } from "react"
import { PageContainer } from "@/components/page-container"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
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
  defaultSettings,
  useSettingsStore,
  type SolveLayoutPreset,
  type ValidationLlm,
} from "@/lib/stores/settings-store"
import { useAuthStore } from "@/lib/stores/auth-store"
import { seedSheets } from "@/lib/seed/sheets"
import { cn } from "@/lib/utils"

const SECTIONS = [
  { id: "session", label: "Daily session" },
  { id: "reviews", label: "Reviews" },
  { id: "struggle", label: "Struggle gates" },
  { id: "editor", label: "Editor" },
  { id: "leetcode", label: "LeetCode" },
  { id: "general", label: "General" },
] as const

/** Highlights the nav entry for whichever section is in view. */
function useActiveSection() {
  const [active, setActive] = useState<string>(SECTIONS[0].id)
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: "-72px 0px -55% 0px", threshold: 0 },
    )
    SECTIONS.forEach((section) => {
      const el = document.getElementById(section.id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])
  return active
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="mb-3">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Card className="divide-y divide-border px-5 py-0">{children}</Card>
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

  // Render defaults until the persisted store rehydrates, so SSR and the first
  // client paint match (avoids hydration drift without any skeleton).
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  const settings = hydrated ? store : defaultSettings

  return (
    <PageContainer
      title="Settings"
      description="Tune sessions, scheduling, the editor, and your LeetCode connection."
    >
      <div className="flex gap-10">
        {/* Sticky in-page nav */}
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
                  )}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
          <Button
            variant="ghost"
            size="sm"
            className="mt-4 w-full justify-start text-muted-foreground"
            onClick={() => store.reset()}
          >
            Reset to defaults
          </Button>
        </nav>

        {/* Sections */}
        <div className="min-w-0 max-w-2xl flex-1 space-y-10">
          <Section
            id="session"
            title="Daily session"
            description="How your Today queue is composed each day."
          >
            <Row label="Active sheet" hint="Feeds the new problems in your session.">
              <Select
                value={settings.activeSheetSlug}
                onValueChange={(value) => store.update({ activeSheetSlug: value })}
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {seedSheets.map((sheet) => (
                    <SelectItem key={sheet.slug} value={sheet.slug}>
                      {sheet.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Row>
            <Row label="Session size" hint="Items composed each day.">
              <Slider
                min={3}
                max={12}
                step={1}
                value={[settings.dailySessionSize]}
                onValueChange={([value]) => store.update({ dailySessionSize: value })}
                className="flex-1"
              />
              <span className="w-6 text-right font-mono text-sm">{settings.dailySessionSize}</span>
            </Row>
            <Row label="Review / new / weak mix" hint="The blend of due, fresh, and weak-pattern items.">
              <span className="font-mono text-sm text-muted-foreground">
                {settings.reviewNewWeakRatio.join(" / ")}
              </span>
            </Row>
          </Section>

          <Section
            id="reviews"
            title="Reviews"
            description="Spaced repetition with FSRS."
          >
            <Row label="Target retention" hint="How well you want to remember at review time.">
              <Slider
                min={0.8}
                max={0.97}
                step={0.01}
                value={[settings.targetRetention]}
                onValueChange={([value]) => store.update({ targetRetention: value })}
                className="flex-1"
              />
              <span className="w-10 text-right font-mono text-sm">
                {Math.round(settings.targetRetention * 100)}%
              </span>
            </Row>
            <Row label="Auto-suggest recall grade" hint="Pre-fill the grade from your attempt signals.">
              <Switch
                checked={settings.autoSuggestGrade}
                onCheckedChange={(checked) => store.update({ autoSuggestGrade: checked })}
              />
            </Row>
          </Section>

          <Section
            id="struggle"
            title="Struggle gates"
            description="Active minutes before a nudge unlocks, by difficulty."
          >
            {(["easy", "medium", "hard"] as const).map((level) => (
              <Row key={level} label={`${level[0].toUpperCase()}${level.slice(1)} budget`}>
                <Slider
                  min={5}
                  max={90}
                  step={5}
                  value={[settings.gateBudgetsMinutes[level]]}
                  onValueChange={([value]) =>
                    store.update({
                      gateBudgetsMinutes: { ...settings.gateBudgetsMinutes, [level]: value },
                    })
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
                onValueChange={([value]) => store.updateEditor({ fontSize: value })}
                className="flex-1"
              />
              <span className="w-10 text-right font-mono text-sm">{settings.editor.fontSize}px</span>
            </Row>
            <Row label="Tab width">
              <Select
                value={String(settings.editor.tabWidth)}
                onValueChange={(value) => store.updateEditor({ tabWidth: Number(value) })}
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[2, 4, 8].map((width) => (
                    <SelectItem key={width} value={String(width)}>{width} spaces</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Row>
            <Row label="Layout preset" hint="Default split for the Solve view.">
              <Select
                value={settings.solveLayoutPreset}
                onValueChange={(value) => store.update({ solveLayoutPreset: value as SolveLayoutPreset })}
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="split-vertical">Split vertical</SelectItem>
                  <SelectItem value="split-horizontal">Split horizontal</SelectItem>
                  <SelectItem value="editor-only">Editor only</SelectItem>
                  <SelectItem value="problem-only">Problem only</SelectItem>
                </SelectContent>
              </Select>
            </Row>
            <Row label="Vim mode">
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
              <Button variant="outline" size="sm" onClick={() => markExpired()}>
                Open cookie dialog
              </Button>
            </Row>
          </Section>

          <Section id="general" title="General" description="Validation, reminders, and appearance.">
            <Row label="Validation LLM" hint="Where the clipboard prompts tell you to paste.">
              <Select
                value={settings.validationLlm}
                onValueChange={(value) => store.update({ validationLlm: value as ValidationLlm })}
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Claude">Claude</SelectItem>
                  <SelectItem value="ChatGPT">ChatGPT</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </Row>
            <Row label="Daily reminder">
              <Select
                value={settings.dailyReminderTime}
                onValueChange={(value) => store.update({ dailyReminderTime: value })}
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["08:00", "09:00", "12:00", "18:00", "21:00"].map((time) => (
                    <SelectItem key={time} value={time}>{time}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Row>
            <Row label="Dark theme" hint="Recall is dark by default.">
              <Switch
                checked={settings.theme === "dark"}
                onCheckedChange={(checked) => store.update({ theme: checked ? "dark" : "light" })}
              />
            </Row>
          </Section>

          <div className="lg:hidden">
            <Button variant="outline" size="sm" onClick={() => store.reset()}>
              Reset to defaults
            </Button>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
