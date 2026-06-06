"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  Play,
  CalendarDays,
  Clock,
  Trophy,
  CircleSlash,
  Timer as TimerIcon,
  Building2,
  Minus,
  Plus,
  Code2,
  Layout,
  Server,
  MessageSquare,
  ChevronDown,
  type LucideIcon,
} from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { apiFetch } from "@/lib/api"
import { useCompanies } from "@/lib/hooks/use-companies"
import type { MockType } from "@/lib/types"
import { cn } from "@/lib/utils"

interface MockRow {
  id: string
  type: MockType
  scheduledAt: string | null
  outcome: { score?: number; verdict?: string } | null
  minutes: number | null
  notes: string | null
  companySlug: string | null
  companyName: string | null
  createdAt: string
}

const MOCK_TYPES: {
  value: MockType
  label: string
  minutes: number
  blurb: string
  icon: LucideIcon
}[] = [
  { value: "coding", label: "Coding", minutes: 45, blurb: "DSA under the clock", icon: Code2 },
  { value: "fe-design", label: "FE System Design", minutes: 45, blurb: "Design a complex UI", icon: Layout },
  { value: "sys-design", label: "System Design", minutes: 45, blurb: "Distributed systems", icon: Server },
  { value: "behavioral", label: "Behavioral", minutes: 30, blurb: "STAR stories, live", icon: MessageSquare },
]

const TYPE_META = Object.fromEntries(MOCK_TYPES.map((t) => [t.value, t])) as Record<
  MockType,
  (typeof MOCK_TYPES)[number]
>

const NO_COMPANY = "__none__"

function isPassed(outcome: MockRow["outcome"]): boolean {
  if (!outcome) return false
  return outcome.verdict === "pass" || (outcome.score ?? 0) >= 70
}

function hasOutcome(outcome: MockRow["outcome"]): boolean {
  return Boolean(outcome?.verdict) || outcome?.score != null
}

export default function MocksPage() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const { data: companyData } = useCompanies()
  const companies = companyData?.companies ?? []

  const { data, isLoading } = useQuery({
    queryKey: ["mocks"],
    queryFn: () => apiFetch<{ mocks: MockRow[] }>("/api/mock"),
  })

  const [type, setType] = useState<MockType>("coding")
  const [companySlug, setCompanySlug] = useState<string>(NO_COMPANY)
  const [count, setCount] = useState(2)
  const [minutes, setMinutes] = useState(45)

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["mocks"] })
    void queryClient.invalidateQueries({ queryKey: ["readiness"] })
  }

  const create = useMutation({
    mutationFn: (vars: { when: string; run: boolean }) =>
      apiFetch<{ id: string | null }>("/api/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          companySlug: companySlug === NO_COMPANY ? null : companySlug,
          scheduledAt: vars.when,
          count,
          minutes,
        }),
      }),
    onSuccess: (res, vars) => {
      if (vars.run && res.id) {
        router.push(`/mocks/${res.id}/run`)
        return
      }
      toast.success("Mock scheduled.")
      invalidate()
    },
    onError: () => toast.error("Couldn't create the mock."),
  })

  const mocks = data?.mocks ?? []
  const now = Date.now()
  const inProgress = mocks.filter(
    (m) => m.scheduledAt && new Date(m.scheduledAt).getTime() <= now && !hasOutcome(m.outcome),
  )
  const upcoming = mocks.filter(
    (m) => m.scheduledAt && new Date(m.scheduledAt).getTime() > now && !hasOutcome(m.outcome),
  )
  const logged = mocks.filter((m) => hasOutcome(m.outcome))

  const passedCount = logged.filter((m) => isPassed(m.outcome)).length
  const scores = logged
    .map((m) => m.outcome?.score)
    .filter((s): s is number => typeof s === "number")
  const avgScore = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : null

  return (
    <PageContainer
      title="Mocks"
      description="Loop simulations under interview conditions — full-screen, timed, scored."
      actions={
        logged.length > 0 ? (
          <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <Pill>{logged.length} run</Pill>
            <Pill>{Math.round((passedCount / logged.length) * 100)}% pass</Pill>
            {avgScore !== null ? <Pill>avg {avgScore}</Pill> : null}
          </div>
        ) : undefined
      }
    >
      {/* ── Start: type cards + control bar ──────────────────────────────── */}
      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Pick a round</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {MOCK_TYPES.map((option) => {
            const active = type === option.value
            const Icon = option.icon
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setType(option.value)}
                className={cn(
                  "group flex flex-col gap-2.5 rounded-2xl border p-4 text-left transition-colors",
                  active
                    ? "border-primary/50 bg-primary/[0.07] ring-1 ring-primary/25"
                    : "border-border bg-card hover:border-border-strong",
                )}
              >
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl transition-colors",
                    active ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-semibold leading-tight">{option.label}</span>
                <span className="text-xs leading-snug text-muted-foreground">{option.blurb}</span>
                <span className="mt-auto flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                  <Clock className="size-3" aria-hidden /> {option.minutes} min
                </span>
              </button>
            )
          })}
        </div>

        {/* Control bar */}
        <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-4 rounded-2xl border border-border bg-card p-4 ring-1 ring-foreground/10">
          <Field label="Target company">
            <Select value={companySlug} onValueChange={setCompanySlug}>
              <SelectTrigger className="w-52">
                <SelectValue placeholder="Any" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_COMPANY}>Any company</SelectItem>
                {companies.map((company) => (
                  <SelectItem key={company.slug} value={company.slug}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Questions">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={() => setCount((c) => Math.max(1, c - 1))}
                disabled={count <= 1}
                aria-label="Fewer questions"
              >
                <Minus className="size-4" aria-hidden />
              </Button>
              <span className="w-6 text-center font-mono text-sm tabular-nums">{count}</span>
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={() => setCount((c) => Math.min(4, c + 1))}
                disabled={count >= 4}
                aria-label="More questions"
              >
                <Plus className="size-4" aria-hidden />
              </Button>
            </div>
          </Field>

          <Field label="Time limit">
            <Select value={String(minutes)} onValueChange={(v) => setMinutes(Number(v))}>
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[15, 30, 45, 60, 90, 120].map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {m} min
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="ml-auto flex items-center gap-2">
            <SchedulePopover
              pending={create.isPending}
              onSchedule={(iso) => create.mutate({ when: iso, run: false })}
            />
            <Button
              size="lg"
              disabled={create.isPending}
              onClick={() => create.mutate({ when: new Date().toISOString(), run: true })}
            >
              <Play className="size-4" aria-hidden /> Start now
            </Button>
          </div>
        </div>
      </section>

      {/* ── In progress ──────────────────────────────────────────────────── */}
      {inProgress.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-medium">
            <TimerIcon className="size-4 text-primary" aria-hidden />
            In progress
          </h2>
          <div className="space-y-2">
            {inProgress.map((mock) => (
              <MockCard key={mock.id} mock={mock} state="in-progress" onLogged={invalidate} />
            ))}
          </div>
        </section>
      ) : null}

      {/* ── Upcoming ─────────────────────────────────────────────────────── */}
      {upcoming.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">Upcoming</h2>
          <div className="space-y-2">
            {upcoming.map((mock) => (
              <MockCard key={mock.id} mock={mock} state="upcoming" onLogged={invalidate} />
            ))}
          </div>
        </section>
      ) : null}

      {/* ── History ──────────────────────────────────────────────────────── */}
      <section className="mt-8">
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">History</h2>
        {isLoading ? (
          <EmptyLine>Loading…</EmptyLine>
        ) : logged.length === 0 ? (
          <EmptyLine>No mocks run yet. Pick a round above and hit “Start now”.</EmptyLine>
        ) : (
          <div className="space-y-2">
            {logged.map((mock) => (
              <MockCard key={mock.id} mock={mock} state="logged" onLogged={invalidate} />
            ))}
          </div>
        )}
      </section>
    </PageContainer>
  )
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-border bg-card px-2.5 py-1">{children}</span>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  )
}

/** shadcn date + time picker: Popover → Calendar + time Input. */
function SchedulePopover({
  onSchedule,
  pending,
}: {
  onSchedule: (iso: string) => void
  pending: boolean
}) {
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState<Date | undefined>(undefined)
  const [time, setTime] = useState("18:00")

  function confirm() {
    if (!date) return
    const [hours, minutes] = time.split(":").map(Number)
    const when = new Date(date)
    when.setHours(hours || 0, minutes || 0, 0, 0)
    onSchedule(when.toISOString())
    setOpen(false)
    setDate(undefined)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="lg">
          <CalendarDays className="size-4" aria-hidden /> Schedule
          <ChevronDown className="size-3.5 opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
          autoFocus
        />
        <div className="flex items-center gap-2 border-t border-border p-3">
          <Clock className="size-4 text-muted-foreground" aria-hidden />
          <Input
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className="w-32"
            aria-label="Time"
          />
          <Button size="sm" className="ml-auto" disabled={!date || pending} onClick={confirm}>
            Schedule
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function EmptyLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
      {children}
    </p>
  )
}

/** Live elapsed timer "mm:ss / Nm" since the mock started. Mount-gated to avoid
 * hydration mismatch. */
function ElapsedTimer({ since, targetMinutes }: { since: string; targetMinutes: number }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  if (now === null) return null
  const sec = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000))
  const over = sec > targetMinutes * 60
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] tabular-nums",
        over ? "border-warning/40 bg-warning/10 text-warning" : "border-primary/40 bg-primary/10 text-primary",
      )}
    >
      <TimerIcon className="size-3" aria-hidden />
      {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")} / {targetMinutes}m
    </span>
  )
}

function MockCard({
  mock,
  state,
  onLogged,
}: {
  mock: MockRow
  state: "in-progress" | "upcoming" | "logged"
  onLogged: () => void
}) {
  const meta = TYPE_META[mock.type]
  const Icon = meta.icon
  const passed = isPassed(mock.outcome)
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3.5 ring-1 ring-foreground/10">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{meta.label}</span>
          {mock.companyName ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Building2 className="size-3" aria-hidden /> {mock.companyName}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {mock.scheduledAt
            ? new Date(mock.scheduledAt).toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })
            : "unscheduled"}
          {mock.notes ? ` · ${mock.notes}` : ""}
        </p>
      </div>

      {state === "in-progress" ? (
        <div className="flex items-center gap-3">
          <ElapsedTimer since={mock.scheduledAt!} targetMinutes={mock.minutes ?? meta.minutes} />
          <Button asChild size="sm">
            <Link href={`/mocks/${mock.id}/run`}>
              <Play className="size-3.5" aria-hidden /> Resume
            </Link>
          </Button>
          <OutcomeDialog mock={mock} onLogged={onLogged} />
        </div>
      ) : state === "upcoming" ? (
        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href={`/mocks/${mock.id}/run`}>
              <Play className="size-3.5" aria-hidden /> Start
            </Link>
          </Button>
          <OutcomeDialog mock={mock} onLogged={onLogged} triggerLabel="Log" />
        </div>
      ) : (
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wide",
            passed
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-destructive/40 bg-destructive/10 text-destructive",
          )}
        >
          {passed ? <Trophy className="size-3" aria-hidden /> : <CircleSlash className="size-3" aria-hidden />}
          {mock.outcome?.verdict ?? (passed ? "pass" : "fail")}
          {mock.outcome?.score != null ? ` · ${mock.outcome.score}` : ""}
        </span>
      )}
    </div>
  )
}

function OutcomeDialog({
  mock,
  onLogged,
  triggerLabel = "Finish & log",
}: {
  mock: MockRow
  onLogged: () => void
  triggerLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const [verdict, setVerdict] = useState<"pass" | "fail">("pass")
  const [score, setScore] = useState(70)
  const [notes, setNotes] = useState("")

  const log = useMutation({
    mutationFn: () =>
      apiFetch(`/api/mock/${mock.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome: { verdict, score }, notes: notes.trim() || null }),
      }),
    onSuccess: () => {
      toast.success("Outcome logged.")
      setOpen(false)
      onLogged()
    },
    onError: () => toast.error("Couldn't log the outcome."),
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Log mock outcome</DialogTitle>
          <DialogDescription>
            How did the {TYPE_META[mock.type].label.toLowerCase()} round go? This feeds your
            company readiness.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Verdict</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={verdict === "pass" ? "default" : "outline"}
                onClick={() => setVerdict("pass")}
                className={verdict === "pass" ? "" : "text-muted-foreground"}
              >
                <Trophy className="size-3.5" aria-hidden /> Pass
              </Button>
              <Button
                type="button"
                variant={verdict === "fail" ? "default" : "outline"}
                onClick={() => setVerdict("fail")}
                className={cn(
                  verdict === "fail" && "bg-destructive text-white hover:bg-destructive/90",
                  verdict !== "fail" && "text-muted-foreground",
                )}
              >
                <CircleSlash className="size-3.5" aria-hidden /> Fail
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Self-score</Label>
              <span className="font-mono text-sm tabular-nums">{score}/100</span>
            </div>
            <Slider min={0} max={100} step={5} value={[score]} onValueChange={([v]) => setScore(v)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs" htmlFor="mock-notes">
              Notes (optional)
            </Label>
            <Textarea
              id="mock-notes"
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="What went well, what to drill next time…"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={log.isPending}>
            Cancel
          </Button>
          <Button onClick={() => log.mutate()} disabled={log.isPending}>
            {log.isPending ? "Saving…" : "Save outcome"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
