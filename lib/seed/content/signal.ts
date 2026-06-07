/**
 * Signal tracks (PRD v3 §05 tracks 8–10). These report completion/outcome rather
 * than a mastery score (track.kind='signal'). Scaffolded for the foundation —
 * content lands in P1 (Resume grader) / P2 (Networking CRM); Mock Interviews
 * surfaces at /mocks and feeds readiness from logged outcomes.
 */
import type { SeedTrack } from "../shape"
import { attachResources } from "./attach-resources"
import { behavioralResources } from "./behavioral-resources"

export const resumeTrack: SeedTrack = {
  slug: "resume",
  name: "Resume Optimization",
  kind: "signal",
  blurb: "A resume that survives senior screens + a bullet bank.",
  modules: [{ slug: "resume-foundations", name: "Foundations", phase: "foundations" }],
  competencies: attachResources(
    [
    {
      slug: "resume-senior-bullets",
      name: "Senior-Bar Bullets",
      moduleSlug: "resume-foundations",
      description: "Impact-first bullets: action verb + scope + quantified result.",
      lesson: {
        bodyMarkdown:
          "A senior resume is judged in ~6–10 seconds per role. The reviewer is scanning for **scope, ownership, and impact** — not a list of responsibilities. Every bullet should answer *\"what changed because you were there?\"*\n\n**The formula (Google's XYZ):** *Accomplished **X**, measured by **Y**, by doing **Z**.* Lead with the outcome, quantify it, then name the action.\n\n- ❌ \"Responsible for improving the checkout service.\"\n- ✅ \"Cut checkout p99 latency 40% (820ms→490ms) by introducing request coalescing and a read-through cache, lifting conversion 1.8%.\"\n\n**What separates a senior bullet from a mid-level one** is the *signals* it carries:\n- **Scope** — team size, system scale (QPS, data volume, $ revenue/cost), blast radius.\n- **Ownership** — you drove it, not \"helped with.\" Name the ambiguity you resolved.\n- **Cross-team leverage** — influenced beyond your own code (aligned 3 teams, set the standard others adopted).\n- **Quantified result** — a number, even an estimate. \"~\" is fine; vague is not.\n\n**The \"so what?\" test:** read each bullet and ask \"so what?\" If the answer isn't already in the bullet, it's incomplete. Numbers and outcomes pass the test; activities don't.\n\n**Tighten ruthlessly:** one line each, strongest bullets first per role, drop anything that doesn't show scope or impact. The clipboard resume grader scores each bullet against this bar.",
        pitfallsMarkdown:
          "- Responsibility lists (\"Responsible for…\", \"Worked on…\", \"Helped with…\") — passive, no ownership.\n- No numbers, or vanity numbers that don't tie to impact.\n- Listing technologies instead of outcomes (\"Used React, Node, AWS\").\n- Burying the result at the end of the sentence instead of leading with it.\n- Same altitude as a mid-level engineer — no scope, no cross-team signal.",
      },
      units: [
        { type: "concept", front: "The shape of a strong senior resume bullet", back: "Accomplished X (outcome, quantified), by doing Z. Impact first, then action. Show scope + ownership, not responsibility." },
        { type: "concept", front: "The \"so what?\" test for a bullet", back: "Read the bullet and ask 'so what?'. If the impact/outcome isn't already stated, the bullet is incomplete — it's describing activity, not result." },
        { type: "fact", front: "Which signals make a bullet read as senior (not mid-level)?", back: "Scope (scale/$/team), ownership (you drove it, resolved ambiguity), cross-team leverage, and a quantified outcome." },
      ],
    },
    ],
    behavioralResources,
  ),
}

export const networkingTrack: SeedTrack = {
  slug: "networking",
  name: "Networking & Referrals",
  kind: "signal",
  blurb: "A pipeline of warm intros & referrals to targets.",
  modules: [{ slug: "networking-foundations", name: "Foundations", phase: "execution" }],
  competencies: attachResources(
    [
    {
      slug: "networking-referral-pipeline",
      name: "Referral Pipeline",
      moduleSlug: "networking-foundations",
      description: "Build and work a pipeline of warm intros per target company.",
      lesson: {
        bodyMarkdown:
          "A referred application is read by a human; a cold application often isn't read at all. Referrals don't lower the bar — they get you *to* the bar. For a senior switch, treat referral generation as a pipeline, not a favor you ask once.\n\n**Why it works:** companies pay referral bonuses because referred hires are higher-signal and stick longer. A referral routes your resume past the keyword filter to a recruiter who actually opens it.\n\n**The pipeline, per target company:**\n1. **Source** — find 2nd-degree connections (ex-colleagues, alumni, people who've engaged with your work). Warm > cold every time.\n2. **Warm up** — engage genuinely before asking: a thoughtful reply, a question about their work. Don't open with the ask.\n3. **Ask well** — make it easy to say yes: a 2-line note + your resume + the specific req ID. \"Would you be comfortable referring me for X? No worries if not — happy to share more context.\"\n4. **Follow up** — one polite nudge after ~5–7 days. Then let it rest.\n\n**Track by warmth and next touch:** for each contact log company, relationship strength (cold / acquaintance / warm), last contact, and next action. Work the warmest leads at your top targets first.\n\n**The outreach message that works:** short, specific, low-pressure, and gives them an easy out. Lead with the genuine connection, name the exact role, attach what they need, and never guilt a non-response.",
        pitfallsMarkdown:
          "- Cold-asking a stranger for a referral with no relationship or context.\n- A long, needy message that's hard to act on — give them the req ID + resume up front.\n- No follow-up, or too many follow-ups (one nudge, then stop).\n- Treating it as a one-time blast instead of an ongoing, tracked pipeline.\n- Only reaching out when you need something — warm the relationship first.",
      },
      units: [
        { type: "concept", front: "Why does a referral materially help vs a cold application?", back: "It routes your resume past the keyword filter to a human recruiter who actually opens it. Referred candidates are higher-signal, so they get read." },
        { type: "concept", front: "What makes a referral ask easy to say yes to?", back: "Short + specific + low-pressure: lead with the genuine connection, name the exact role/req, attach your resume, and give an explicit easy-out." },
      ],
    },
    ],
    behavioralResources,
  ),
}

export const mockInterviewsTrack: SeedTrack = {
  slug: "mock-interviews",
  name: "Mock Interviews",
  kind: "signal",
  blurb: "Full-round simulation under realistic conditions.",
  modules: [{ slug: "mock-foundations", name: "Foundations", phase: "advanced" }],
  competencies: attachResources(
    [
    {
      slug: "mock-full-loop",
      name: "Full-Loop Simulation",
      moduleSlug: "mock-foundations",
      description: "Run timed mocks (coding / FE-design / behavioral); log outcomes.",
      lesson: {
        bodyMarkdown:
          "Solving problems untimed at your desk and performing under interview pressure are *different skills*. The gap between them is where most prepared candidates fail. A mock is the only way to practice the second skill, and it's the **strongest readiness signal** you have — outcomes feed company readiness directly.\n\n**Run it realistically or it doesn't count:**\n- **Timed**, single sitting, no pausing, no peeking at notes or solutions.\n- **Verbalize constantly** — narrate your thinking out loud, as you must in the real loop. Silent solving doesn't transfer.\n- **Constraints on** — for coding, no running the code first; reason about correctness. For design, whiteboard/talk, don't polish.\n- A real interviewer (peer, Pramp, interviewing.io) beats self-mock because the pressure and the follow-up questions are the point.\n\n**Simulate the full loop, not just one round:** real onsites are 4–6 back-to-back rounds, and stamina/context-switching is part of what's tested. Periodically run coding + design + behavioral in sequence.\n\n**The debrief is where the learning is.** Right after, before you forget, log: the verdict per round, where time went, where you froze or hand-waved, and the *one* thing to fix next. Feed those gaps back into your error log and weak-area practice.\n\n**Cadence:** start light, ramp as the date approaches — a mock a week early, 2–3 per week in the final stretch. Schedule and run them at /mocks; each logged outcome updates your readiness.",
        pitfallsMarkdown:
          "- \"Mocking\" untimed, with notes open, or running the code — that's just practice, not a mock.\n- Solving silently — the real loop requires you to think out loud and the skill must be rehearsed.\n- Skipping the debrief, so the same gap repeats next time.\n- Only ever doing coding mocks; design and behavioral need the same reps.\n- Starting mocks too late — they're a skill that improves with reps, so begin before you feel ready.",
      },
      units: [
        { type: "concept", front: "Why is a mock a better signal than untimed practice?", back: "Solving untimed and performing under pressure are different skills. Mocks train the second one — timed, verbalized, constraint-on — which is what the real loop tests." },
        { type: "concept", front: "Where is most of a mock's value captured?", back: "The debrief: log the per-round verdict, where you froze/hand-waved, and the one thing to fix — then feed it into weak-area practice." },
      ],
    },
    ],
    behavioralResources,
  ),
}
