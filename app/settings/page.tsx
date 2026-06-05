"use client"

import { useEffect, useState } from "react"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  defaultSettings,
  useSettingsStore,
  type SolveLayoutPreset,
  type ValidationLlm,
} from "@/lib/stores/settings-store"
import { useAuthStore } from "@/lib/stores/auth-store"
import { seedSheets } from "@/lib/seed/sheets"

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
    <div className="flex items-center justify-between gap-6 py-3">
      <div>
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

  // Render defaults until the persisted store rehydrates, so SSR and the first
  // client paint match (avoids hydration drift without any skeleton).
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  const settings = hydrated ? store : defaultSettings

  return (
    <PageContainer title="Settings" description="Tune sessions, scheduling, the editor, and your LeetCode connection.">
      <Tabs defaultValue="session">
        <TabsList>
          <TabsTrigger value="session">Session</TabsTrigger>
          <TabsTrigger value="struggle">Struggle</TabsTrigger>
          <TabsTrigger value="editor">Editor</TabsTrigger>
          <TabsTrigger value="leetcode">LeetCode</TabsTrigger>
          <TabsTrigger value="general">General</TabsTrigger>
        </TabsList>

        <TabsContent value="session">
          <Card>
            <CardContent className="divide-y divide-border py-2">
              <Row label="Active sheet" hint="Feeds the New queue.">
                <Select
                  value={settings.activeSheetSlug}
                  onValueChange={(value) => store.update({ activeSheetSlug: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {seedSheets.map((sheet) => (
                      <SelectItem key={sheet.slug} value={sheet.slug}>
                        {sheet.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Row>
              <Row label="Daily session size" hint="Items composed each day.">
                <Slider
                  min={3}
                  max={12}
                  step={1}
                  value={[settings.dailySessionSize]}
                  onValueChange={([value]) => store.update({ dailySessionSize: value })}
                  className="flex-1"
                />
                <span className="w-6 text-right font-mono text-sm">
                  {settings.dailySessionSize}
                </span>
              </Row>
              <Row label="Target retention" hint="FSRS optimisation target.">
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
              <Row label="Review / New / Weak ratio" hint="Session composition mix.">
                <span className="font-mono text-sm text-muted-foreground">
                  {settings.reviewNewWeakRatio.join(" / ")}
                </span>
              </Row>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="struggle">
          <Card>
            <CardContent className="divide-y divide-border py-2">
              {(["easy", "medium", "hard"] as const).map((level) => (
                <Row
                  key={level}
                  label={`${level[0].toUpperCase()}${level.slice(1)} gate budget`}
                  hint="Active minutes before a nudge unlocks."
                >
                  <Slider
                    min={5}
                    max={90}
                    step={5}
                    value={[settings.gateBudgetsMinutes[level]]}
                    onValueChange={([value]) =>
                      store.update({
                        gateBudgetsMinutes: {
                          ...settings.gateBudgetsMinutes,
                          [level]: value,
                        },
                      })
                    }
                    className="flex-1"
                  />
                  <span className="w-12 text-right font-mono text-sm">
                    {settings.gateBudgetsMinutes[level]}m
                  </span>
                </Row>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="editor">
          <Card>
            <CardContent className="divide-y divide-border py-2">
              <Row label="Font size">
                <Slider
                  min={11}
                  max={20}
                  step={1}
                  value={[settings.editor.fontSize]}
                  onValueChange={([value]) => store.updateEditor({ fontSize: value })}
                  className="flex-1"
                />
                <span className="w-10 text-right font-mono text-sm">
                  {settings.editor.fontSize}px
                </span>
              </Row>
              <Row label="Tab width">
                <Select
                  value={String(settings.editor.tabWidth)}
                  onValueChange={(value) =>
                    store.updateEditor({ tabWidth: Number(value) })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[2, 4, 8].map((width) => (
                      <SelectItem key={width} value={String(width)}>
                        {width} spaces
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Row>
              <Row label="Vim mode">
                <Switch
                  checked={settings.editor.vimMode}
                  onCheckedChange={(checked) => store.updateEditor({ vimMode: checked })}
                />
              </Row>
              <Row label="Minimap">
                <Switch
                  checked={settings.editor.minimap}
                  onCheckedChange={(checked) => store.updateEditor({ minimap: checked })}
                />
              </Row>
              <Row label="Word wrap">
                <Switch
                  checked={settings.editor.wordWrap}
                  onCheckedChange={(checked) => store.updateEditor({ wordWrap: checked })}
                />
              </Row>
              <Row label="Solve layout preset">
                <Select
                  value={settings.solveLayoutPreset}
                  onValueChange={(value) =>
                    store.update({ solveLayoutPreset: value as SolveLayoutPreset })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="split-vertical">Split vertical</SelectItem>
                    <SelectItem value="split-horizontal">Split horizontal</SelectItem>
                    <SelectItem value="editor-only">Editor only (zen)</SelectItem>
                    <SelectItem value="problem-only">Problem only</SelectItem>
                  </SelectContent>
                </Select>
              </Row>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leetcode">
          <Card>
            <CardContent className="py-2">
              <Row label="Session status" hint="Your LeetCode cookie validity.">
                <span className="flex items-center gap-2 text-sm">
                  <span
                    className={`size-2 rounded-full ${leetcodeValid ? "bg-primary" : "bg-destructive"}`}
                  />
                  {leetcodeValid ? "Live" : "Expired"}
                </span>
              </Row>
              <Separator />
              <Row label="Re-authenticate" hint="Paste a fresh session + csrf cookie.">
                <Button variant="outline" size="sm" onClick={() => markExpired()}>
                  Open cookie dialog
                </Button>
              </Row>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="general">
          <Card>
            <CardContent className="divide-y divide-border py-2">
              <Row label="Validation LLM" hint="Target for clipboard validation prompts.">
                <Select
                  value={settings.validationLlm}
                  onValueChange={(value) =>
                    store.update({ validationLlm: value as ValidationLlm })
                  }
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
              </Row>
              <Row label="Auto-suggest recall grade" hint="From attempt signals.">
                <Switch
                  checked={settings.autoSuggestGrade}
                  onCheckedChange={(checked) => store.update({ autoSuggestGrade: checked })}
                />
              </Row>
              <Row label="Daily reminder time">
                <Select
                  value={settings.dailyReminderTime}
                  onValueChange={(value) => store.update({ dailyReminderTime: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["08:00", "09:00", "12:00", "18:00", "21:00"].map((time) => (
                      <SelectItem key={time} value={time}>
                        {time}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Row>
              <Row label="Theme" hint="Dark by default.">
                <Switch
                  checked={settings.theme === "dark"}
                  onCheckedChange={(checked) =>
                    store.update({ theme: checked ? "dark" : "light" })
                  }
                />
              </Row>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageContainer>
  )
}
