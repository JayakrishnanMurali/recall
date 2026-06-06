"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { CalendarPlus, Trophy, CircleSlash } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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

const MOCK_TYPES: { value: MockType; label: string }[] = [
  { value: "coding", label: "Coding" },
  { value: "fe-design", label: "FE System Design" },
  { value: "sys-design", label: "System Design" },
  { value: "behavioral", label: "Behavioral" },
]

const TYPE_LABEL: Record<MockType, string> = {
  coding: "Coding",
  "fe-design": "FE System Design",
  "sys-design": "System Design",
  behavioral: "Behavioral",
}

const NO_COMPANY = "__none__"

function isPassed(outcome: MockRow["outcome"]): boolean {
  if (!outcome) return false
  return outcome.verdict === "pass" || (outcome.score ?? 0) >= 70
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
  const [scheduledAt, setScheduledAt] = useState<string>("")

  const schedule = useMutation({
    mutationFn: () =>
      apiFetch<{ id: string | null }>("/api/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          companySlug: companySlug === NO_COMPANY ? null : companySlug,
          scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        }),
      }),
    onSuccess: () => {
      toast.success("Mock scheduled.")
      setScheduledAt("")
      void queryClient.invalidateQueries({ queryKey: ["mocks"] })
      void queryClient.invalidateQueries({ queryKey: ["readiness"] })
    },
    onError: () => toast.error("Couldn't schedule the mock."),
  })

  const mocks = data?.mocks ?? []
  const now = Date.now()
  const upcoming = mocks.filter(
    (mock) => mock.scheduledAt && new Date(mock.scheduledAt).getTime() >= now && !mock.outcome?.verdict,
  )
  const logged = mocks.filter((mock) => !upcoming.includes(mock))

  return (
    <PageContainer
      title="Mocks"
      description="Loop simulations — the signal that you can perform under interview conditions, not just solve in isolation."
    >
      {/* Schedule form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <CalendarPlus className="size-4 text-primary" aria-hidden />
            Schedule a mock
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label className="text-xs">Type</Label>
              <Select value={type} onValueChange={(value) => setType(value as MockType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MOCK_TYPES.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Company (optional)</Label>
              <Select value={companySlug} onValueChange={setCompanySlug}>
                <SelectTrigger>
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
            <div className="space-y-1.5">
              <Label className="text-xs" htmlFor="mock-date">
                Date
              </Label>
              <Input
                id="mock-date"
                type="datetime-local"
                value={scheduledAt}
                onChange={(event) => setScheduledAt(event.target.value)}
              />
            </div>
            <Button disabled={schedule.isPending} onClick={() => schedule.mutate()}>
              Schedule
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Upcoming */}
      <section className="mt-6">
        <h2 className="mb-3 text-sm font-medium">Upcoming</h2>
        {isLoading ? (
          <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
            Loading…
          </p>
        ) : upcoming.length === 0 ? (
          <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
            No mocks scheduled. Book one above to pressure-test a loop.
          </p>
        ) : (
          <div className="space-y-2">
            {upcoming.map((mock) => (
              <MockCard key={mock.id} mock={mock} />
            ))}
          </div>
        )}
      </section>

      {/* Logged outcomes */}
      {logged.length > 0 ? (
        <section className="mt-6">
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">Logged</h2>
          <div className="space-y-2">
            {logged.map((mock) => (
              <MockCard key={mock.id} mock={mock} />
            ))}
          </div>
        </section>
      ) : null}
    </PageContainer>
  )
}

function MockCard({ mock }: { mock: MockRow }) {
  const passed = isPassed(mock.outcome)
  const hasOutcome = Boolean(mock.outcome?.verdict) || mock.outcome?.score != null
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-card px-4 py-3.5 ring-1 ring-foreground/10">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{TYPE_LABEL[mock.type]}</span>
          {mock.companyName ? (
            <span className="text-xs text-muted-foreground">· {mock.companyName}</span>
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
      {hasOutcome ? (
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wide",
            passed
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-destructive/40 bg-destructive/10 text-destructive",
          )}
        >
          {passed ? (
            <Trophy className="size-3" aria-hidden />
          ) : (
            <CircleSlash className="size-3" aria-hidden />
          )}
          {mock.outcome?.verdict ?? (passed ? "pass" : "fail")}
          {mock.outcome?.score != null ? ` · ${mock.outcome.score}` : ""}
        </span>
      ) : (
        <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wide text-muted-foreground">
          scheduled
        </span>
      )}
    </div>
  )
}
