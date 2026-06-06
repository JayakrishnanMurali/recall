"use client"

import { useEffect, useState } from "react"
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
} from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  notes: string | null
  companySlug: string | null
  companyName: string | null
  createdAt: string
}

const MOCK_TYPES: { value: MockType; label: string; minutes: number }[] = [
  { value: "coding", label: "Coding", minutes: 45 },
  { value: "fe-design", label: "FE System Design", minutes: 45 },
  { value: "sys-design", label: "System Design", minutes: 45 },
  { value: "behavioral", label: "Behavioral", minutes: 30 },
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
  const { data: companyData } = useCompanies()
  const companies = companyData?.companies ?? []

  const { data, isLoading } = useQuery({
    queryKey: ["mocks"],
    queryFn: () => apiFetch<{ mocks: MockRow[] }>("/api/mock"),
  })

  const [type, setType] = useState<MockType>("coding")
  const [companySlug, setCompanySlug] = useState<string>(NO_COMPANY)

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["mocks"] })
    void queryClient.invalidateQueries({ queryKey: ["readiness"] })
  }

  const create = useMutation({
    mutationFn: (when: string) =>
      apiFetch<{ id: string | null }>("/api/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          companySlug: companySlug === NO_COMPANY ? null : companySlug,
          scheduledAt: when,
        }),
      }),
    onSuccess: (_res, when) => {
      const startedNow = Math.abs(new Date(when).getTime() - Date.now()) < 60_000
      toast.success(startedNow ? "Mock started — timer's running." : "Mock scheduled.")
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
  const selected = TYPE_META[type]

  return (
    <PageContainer
      title="Mocks"
      description="Loop simulations — the signal that you can perform under interview conditions, not just solve in isolation."
    >
      {/* ── Run a mock ───────────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Play className="size-4 text-primary" aria-hidden />
            Run a mock
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Type — segmented */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Type</Label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {MOCK_TYPES.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant={type === option.value ? "default" : "outline"}
                  className="justify-center"
                  onClick={() => setType(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Company */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Target company (optional)</Label>
            <Select value={companySlug} onValueChange={setCompanySlug}>
              <SelectTrigger className="w-full sm:w-72">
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
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              {selected.label} · <span className="text-foreground">~{selected.minutes} min</span> timed
            </p>
            <div className="flex items-center gap-2">
              <SchedulePopover
                pending={create.isPending}
                onSchedule={(iso) => create.mutate(iso)}
              />
              <Button
                disabled={create.isPending}
                onClick={() => create.mutate(new Date().toISOString())}
              >
                <Play className="size-3.5" aria-hidden /> Start now
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── In progress ──────────────────────────────────────────────────── */}
      {inProgress.length > 0 ? (
        <section className="mt-6">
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
      <section className="mt-6">
        <h2 className="mb-3 text-sm font-medium">Upcoming</h2>
        {isLoading ? (
          <EmptyLine>Loading…</EmptyLine>
        ) : upcoming.length === 0 ? (
          <EmptyLine>Nothing scheduled. Hit “Start now” to run one immediately.</EmptyLine>
        ) : (
          <div className="space-y-2">
            {upcoming.map((mock) => (
              <MockCard key={mock.id} mock={mock} state="upcoming" onLogged={invalidate} />
            ))}
          </div>
        )}
      </section>

      {/* ── Logged ───────────────────────────────────────────────────────── */}
      {logged.length > 0 ? (
        <section className="mt-6">
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">Logged</h2>
          <div className="space-y-2">
            {logged.map((mock) => (
              <MockCard key={mock.id} mock={mock} state="logged" onLogged={invalidate} />
            ))}
          </div>
        </section>
      ) : null}
    </PageContainer>
  )
}

/** shadcn date + time picker: Popover → Calendar + time Input. Replaces the
 * native datetime-local. */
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
        <Button variant="outline">
          <CalendarDays className="size-3.5" aria-hidden /> Schedule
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
    <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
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
  const passed = isPassed(mock.outcome)
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-card px-4 py-3.5 ring-1 ring-foreground/10">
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
          <ElapsedTimer since={mock.scheduledAt!} targetMinutes={meta.minutes} />
          <OutcomeDialog mock={mock} onLogged={onLogged} />
        </div>
      ) : state === "upcoming" ? (
        <OutcomeDialog mock={mock} onLogged={onLogged} triggerLabel="Log outcome" />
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
                className={
                  verdict === "fail" ? "bg-destructive text-white hover:bg-destructive/90" : "text-muted-foreground"
                }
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
