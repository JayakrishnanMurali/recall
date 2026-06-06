/**
 * Signal tracks (PRD v3 §05 tracks 8–10). These report completion/outcome rather
 * than a mastery score (track.kind='signal'). Scaffolded for the foundation —
 * content lands in P1 (Resume grader) / P2 (Networking CRM); Mock Interviews
 * surfaces at /mocks and feeds readiness from logged outcomes.
 */
import type { SeedTrack } from "../shape"

export const resumeTrack: SeedTrack = {
  slug: "resume",
  name: "Resume Optimization",
  kind: "signal",
  blurb: "A resume that survives senior screens + a bullet bank.",
  modules: [{ slug: "resume-foundations", name: "Foundations", phase: "foundations" }],
  competencies: [
    {
      slug: "resume-senior-bullets",
      name: "Senior-Bar Bullets",
      moduleSlug: "resume-foundations",
      description: "Impact-first bullets: action verb + scope + quantified result.",
      lesson: {
        bodyMarkdown:
          "Senior resume bullets lead with impact: `<strong action verb> <what> → <quantified result>`. Show scope (team size, scale, $), ownership, and outcome — not responsibilities. The clipboard resume grader (P1) scores each bullet against this bar.",
        pitfallsMarkdown: "- Responsibility lists ('Responsible for…').\n- No numbers.",
      },
      units: [
        { type: "concept", front: "The shape of a strong senior resume bullet", back: "Strong action verb + what you did + quantified result/scope. Impact first, not responsibility." },
      ],
    },
  ],
}

export const networkingTrack: SeedTrack = {
  slug: "networking",
  name: "Networking & Referrals",
  kind: "signal",
  blurb: "A pipeline of warm intros & referrals to targets.",
  modules: [{ slug: "networking-foundations", name: "Foundations", phase: "execution" }],
  competencies: [
    {
      slug: "networking-referral-pipeline",
      name: "Referral Pipeline",
      moduleSlug: "networking-foundations",
      description: "Build and work a pipeline of warm intros per target company.",
      lesson: {
        bodyMarkdown:
          "Referrals beat cold applications. Track contacts by company and warmth, and run a follow-up cadence. CRM lands in P2; for now, log target-company contacts and next touch manually.",
      },
      units: [],
    },
  ],
}

export const mockInterviewsTrack: SeedTrack = {
  slug: "mock-interviews",
  name: "Mock Interviews",
  kind: "signal",
  blurb: "Full-round simulation under realistic conditions.",
  modules: [{ slug: "mock-foundations", name: "Foundations", phase: "advanced" }],
  competencies: [
    {
      slug: "mock-full-loop",
      name: "Full-Loop Simulation",
      moduleSlug: "mock-foundations",
      description: "Run timed mocks (coding / FE-design / behavioral); log outcomes.",
      lesson: {
        bodyMarkdown:
          "Mocks are the closest proxy to the real loop and the strongest readiness signal. Run them timed and under realistic constraints; log the outcome per round. Outcomes feed company readiness directly. Scheduling + the runner live at /mocks (P1).",
      },
      units: [],
    },
  ],
}
