/**
 * Behavioral track (PRD v3 §05 track 7, §09). STAR stories are both authored
 * content AND FSRS cards (type='story') — recall the story cold, then check
 * structure/impact, grade, reschedule (PRD §09). The clipboard story grader
 * scores the recalled telling. Seeded with theme scaffolds the user fills in.
 */
import type { SeedCompetency, SeedTrack } from "../shape"
import { attachResources } from "./attach-resources"
import { behavioralResources } from "./behavioral-resources"

const behavioralCompetencies: SeedCompetency[] = [
  {
    slug: "behavioral-star-method",
    name: "STAR Structure",
    moduleSlug: "behavioral-foundations",
    description: "Tell a story as Situation–Task–Action–Result with senior scope.",
    lesson: {
      bodyMarkdown:
        "Senior behavioral rounds fail not from lack of stories but from delivering them **unstructured under pressure**. STAR keeps you tight: **Situation** (1–2 sentences of context), **Task** (your specific responsibility), **Action** (what *you* did — 'I', not 'we'), **Result** (quantified impact + what you learned). Aim for senior signals: scope, ownership, influence without authority, handling conflict, and measurable outcome.",
      pitfallsMarkdown: "- 'We' instead of 'I' — losing your individual contribution.\n- Burying the result or omitting numbers.\n- A two-minute Situation and a ten-second Action.",
    },
    units: [
      { type: "concept", front: "STAR — what goes in each letter for a senior bar?", back: "Situation (brief context), Task (your responsibility), Action (what *I* did), Result (quantified impact + learning). Weight toward Action + Result." },
      { type: "tradeoff", front: "'We' vs 'I' in a behavioral answer", back: "Use 'I' for your contribution; 'we' hides individual signal the interviewer is scoring." },
    ],
  },
  {
    slug: "behavioral-conflict",
    name: "Conflict & Disagreement",
    moduleSlug: "behavioral-themes",
    description: "Disagreeing with a peer/senior and driving to resolution.",
    stories: [
      {
        title: "Disagreed with a senior engineer on architecture",
        themes: ["conflict", "influence"],
        situation: "",
        task: "",
        action: "",
        result: "",
      },
    ],
    units: [
      { type: "story", front: "Tell me about a time you disagreed with a senior engineer.", back: "(Recall your STAR story cold, then reveal and grade structure + impact.)" },
    ],
    exercises: [
      {
        kind: "behavioral",
        slug: "behavioral-conflict-drill",
        title: "Conflict story — deliver to a senior bar",
        promptMarkdown:
          "Answer: \"Tell me about a time you disagreed with a senior engineer.\" Write it as STAR, then grade the recalled telling via the clipboard story grader.",
        estimateMinutes: 15,
      },
    ],
  },
  {
    slug: "behavioral-leadership",
    name: "Leadership & Ownership",
    moduleSlug: "behavioral-themes",
    description: "Driving a project end-to-end; influence without authority.",
    stories: [
      {
        title: "Led a project that was failing and turned it around",
        themes: ["leadership", "scope", "impact"],
        situation: "",
        task: "",
        action: "",
        result: "",
      },
    ],
    units: [
      { type: "story", front: "Tell me about a time you took ownership of something outside your role.", back: "(Recall your STAR story cold, then reveal and grade.)" },
    ],
    exercises: [
      {
        kind: "behavioral",
        slug: "behavioral-leadership-drill",
        title: "Leadership story — deliver to a senior bar",
        promptMarkdown:
          "Answer: \"Tell me about a time you took ownership of something outside your role.\" Write it as STAR, then grade it via the clipboard story grader.",
        estimateMinutes: 15,
      },
    ],
  },
  {
    slug: "behavioral-failure",
    name: "Failure & Growth",
    moduleSlug: "behavioral-themes",
    description: "A mistake, what you learned, and how you changed.",
    stories: [
      {
        title: "A production incident I caused and what I changed",
        themes: ["failure", "growth"],
        situation: "",
        task: "",
        action: "",
        result: "",
      },
    ],
    units: [
      { type: "story", front: "Tell me about a time you failed.", back: "(Recall your STAR story cold, then reveal and grade.)" },
    ],
    exercises: [
      {
        kind: "behavioral",
        slug: "behavioral-failure-drill",
        title: "Failure story — deliver to a senior bar",
        promptMarkdown:
          "Answer: \"Tell me about a time you failed.\" Write it as STAR, then grade it via the clipboard story grader.",
        estimateMinutes: 15,
      },
    ],
  },
  {
    slug: "behavioral-ambiguity",
    name: "Ambiguity & Decision-Making",
    moduleSlug: "behavioral-senior-themes",
    description: "Making a high-stakes call with incomplete information.",
    lesson: {
      bodyMarkdown:
        "Senior engineers are paid to **act under uncertainty**. The interviewer wants to see a decision process, not luck: how you **framed the problem**, what information you gathered, the **options you weighed**, the **bias-for-action** call you made with what you had, and how you de-risked (reversible steps, a kill switch, a metric to watch). Distinguish **one-way vs two-way doors** — move fast on reversible decisions, deliberate on irreversible ones. The strong ending isn't 'and it worked' — it's the outcome *plus* what your decision framework taught you for next time. Avoid analysis paralysis and avoid recklessness; show calibrated judgment.",
      pitfallsMarkdown: "- 'We didn't have enough info' as an excuse for inaction.\n- A decision with no stated alternatives or tradeoffs.\n- No de-risking — betting the company on an irreversible call.\n- Result with no reflection on the decision process itself.",
    },
    stories: [
      {
        title: "Made a high-stakes call with incomplete information",
        themes: ["ambiguity", "judgment", "bias-for-action"],
        situation: "",
        task: "",
        action: "",
        result: "",
      },
    ],
    units: [
      { type: "story", front: "Tell me about a time you had to make a decision with incomplete information.", back: "(Recall your STAR story cold: how you framed it, the options you weighed, the call you made, how you de-risked. Then reveal and grade.)" },
      { type: "concept", front: "One-way vs two-way door decisions", back: "Reversible (two-way door): decide fast, you can undo it. Irreversible (one-way door): deliberate, gather more, de-risk. Calibrate your speed to reversibility." },
    ],
    exercises: [
      {
        kind: "behavioral",
        slug: "behavioral-ambiguity-drill",
        title: "Ambiguity story — deliver to a senior bar",
        promptMarkdown:
          "Answer: \"Tell me about a time you made an important decision with incomplete information.\" Show how you framed the problem, the options and tradeoffs, the call, and how you de-risked it. Write it as STAR, then grade it via the clipboard story grader.",
        estimateMinutes: 15,
      },
    ],
  },
  {
    slug: "behavioral-mentorship",
    name: "Mentorship & Growing Others",
    moduleSlug: "behavioral-senior-themes",
    description: "Developing engineers; multiplying impact through others.",
    lesson: {
      bodyMarkdown:
        "At senior+, **force multiplication** is a core signal — you're scored on how you raise the people around you, not just your own output. Tell a story where you **diagnosed someone's specific gap** (a skill, confidence, scope), chose a deliberate intervention (pairing, stretch assignment, structured feedback, sponsorship — not just 'I helped'), adjusted your approach to the person, and can point to a **concrete growth outcome** (they shipped X solo, got promoted, became the owner of Y). The senior move is meeting people where they are and **transferring ownership** rather than doing it for them. Quantify the multiplier: one mentee's growth that unblocked a team is a stronger result than abstract 'they improved'.",
      pitfallsMarkdown: "- 'I helped a junior' with no specific gap, intervention, or outcome.\n- Doing the work *for* them instead of growing their ownership.\n- Taking credit for their growth instead of evidencing it.\n- No measurable result (promotion, shipped solo, became owner).",
    },
    stories: [
      {
        title: "Mentored an engineer from struggling to owning a domain",
        themes: ["mentorship", "force-multiplier", "growth"],
        situation: "",
        task: "",
        action: "",
        result: "",
      },
    ],
    units: [
      { type: "story", front: "Tell me about a time you mentored or developed another engineer.", back: "(Recall your STAR story cold: the gap you diagnosed, the deliberate intervention, the ownership you transferred, the growth outcome. Then reveal and grade.)" },
      { type: "concept", front: "What makes a strong mentorship story at senior level?", back: "A specific diagnosed gap, a deliberate intervention (pairing/stretch/sponsorship), transferred ownership (not doing it for them), and a concrete outcome (promotion, solo ship, became owner)." },
    ],
    exercises: [
      {
        kind: "behavioral",
        slug: "behavioral-mentorship-drill",
        title: "Mentorship story — deliver to a senior bar",
        promptMarkdown:
          "Answer: \"Tell me about a time you helped another engineer grow.\" Show the specific gap, your deliberate intervention, how you transferred ownership, and the measurable outcome. Write it as STAR, then grade it via the clipboard story grader.",
        estimateMinutes: 15,
      },
    ],
  },
  {
    slug: "behavioral-cross-team-influence",
    name: "Cross-Team Influence & Stakeholder Management",
    moduleSlug: "behavioral-senior-themes",
    description: "Driving alignment across teams without authority.",
    lesson: {
      bodyMarkdown:
        "Senior scope means impact **beyond your own team**, usually **without formal authority**. The interviewer is probing for **stakeholder management**: identifying who's affected, understanding each party's incentives, building a coalition, and aligning people behind a shared outcome. Strong stories show you **tailored the message to the audience** (data for an eng lead, risk/timeline for a PM, customer impact for a director), surfaced and resolved competing priorities, and drove a decision rather than waiting for consensus to appear. The persuasion is via **data, shared goals, and trust**, not title. Land the result as organizational impact — a standard adopted, two teams unblocked, a cross-org migration shipped.",
      pitfallsMarkdown: "- Influence framed as 'I convinced them' with no read of their incentives.\n- Same pitch to every audience instead of tailoring.\n- Waiting for consensus instead of driving alignment.\n- Result scoped to your own team, not cross-org impact.",
    },
    stories: [
      {
        title: "Drove a cross-team initiative without authority over the teams",
        themes: ["influence", "stakeholder-management", "alignment"],
        situation: "",
        task: "",
        action: "",
        result: "",
      },
    ],
    units: [
      { type: "story", front: "Tell me about a time you influenced a team you had no authority over.", back: "(Recall your STAR story cold: the stakeholders and their incentives, how you tailored the message, how you built the coalition and drove the decision, the cross-org outcome. Then reveal and grade.)" },
      { type: "concept", front: "How do you influence without authority?", back: "Map stakeholders and their incentives, tailor the message to each audience, build a coalition around a shared goal, and persuade with data/trust — then drive a decision rather than wait for consensus." },
    ],
    exercises: [
      {
        kind: "behavioral",
        slug: "behavioral-cross-team-influence-drill",
        title: "Cross-team influence story — deliver to a senior bar",
        promptMarkdown:
          "Answer: \"Tell me about a time you had to align multiple teams or stakeholders you didn't manage.\" Show the stakeholder map, how you tailored your approach, how you built buy-in, and the organizational outcome. Write it as STAR, then grade it via the clipboard story grader.",
        estimateMinutes: 15,
      },
    ],
  },
  {
    slug: "behavioral-deadlines-prioritization",
    name: "Tight Deadlines & Prioritization",
    moduleSlug: "behavioral-senior-themes",
    description: "Delivering under pressure by cutting scope, not corners.",
    lesson: {
      bodyMarkdown:
        "This theme tests **judgment under constraint**: when there isn't time for everything, what do you cut and how do you communicate it? Strong answers show **explicit prioritization** (impact vs effort, what's truly must-have vs nice-to-have, the riskiest assumption first), **scope negotiation with stakeholders** rather than silently slipping, and protecting **non-negotiables** (correctness, security, the user) while trading the negotiables (polish, edge cases, internal nice-to-haves). The senior signal is cutting **scope, not corners** — shipping a smaller correct thing on time and being transparent about the tradeoff, instead of cutting quality or going dark. End with the delivered outcome and the cost of the things you deferred (and whether you came back for them).",
      pitfallsMarkdown: "- 'I worked nights and got it all done' — heroics, not prioritization.\n- Cutting quality/tests silently to hit a date.\n- Slipping the deadline without renegotiating scope or warning stakeholders.\n- No framework for what you prioritized and why.",
    },
    stories: [
      {
        title: "Hit an immovable deadline by renegotiating scope",
        themes: ["prioritization", "delivery", "pressure"],
        situation: "",
        task: "",
        action: "",
        result: "",
      },
    ],
    units: [
      { type: "story", front: "Tell me about a time you had to deliver under a tight deadline.", back: "(Recall your STAR story cold: how you prioritized, what you cut and protected, how you renegotiated scope, and what you shipped. Then reveal and grade.)" },
      { type: "concept", front: "Cutting scope vs cutting corners", back: "Cut scope: ship a smaller correct thing on time, transparently defer the rest. Cut corners: silently drop quality/tests/security. Seniors cut scope and negotiate it, never corners." },
    ],
    exercises: [
      {
        kind: "behavioral",
        slug: "behavioral-deadlines-prioritization-drill",
        title: "Deadline/prioritization story — deliver to a senior bar",
        promptMarkdown:
          "Answer: \"Tell me about a time you had to deliver something important under a tight deadline.\" Show how you prioritized, what you cut versus protected, how you renegotiated scope, and the outcome. Write it as STAR, then grade it via the clipboard story grader.",
        estimateMinutes: 15,
      },
    ],
  },
  {
    slug: "behavioral-disagree-and-commit",
    name: "Disagree & Commit",
    moduleSlug: "behavioral-senior-themes",
    description: "Backing a decision you argued against, wholeheartedly.",
    lesson: {
      bodyMarkdown:
        "A favorite at companies with this as a literal principle: can you **voice strong dissent and then fully commit** to the chosen path? The arc is: you disagreed and made your case **clearly with evidence**, a decision went the other way (a peer's, a leader's, or the group's), and then you **committed without resentment or sabotage** — executing as if it were your own idea, not slow-walking it or saying 'I told you so'. The maturity signals are emotional regulation, prioritizing the team's velocity over being right, and **how you reacted to the outcome** (whether you were proven right or wrong). Avoid two failure modes: being a pushover who never disagrees, and being someone who 'commits' on paper but undermines in practice.",
      pitfallsMarkdown: "- Never actually disagreeing (no spine) — or never committing (no team player).\n- 'Committing' while quietly slow-walking or undermining.\n- An 'I told you so' ending instead of graceful execution.\n- No evidence behind the original disagreement.",
    },
    stories: [
      {
        title: "Disagreed with a direction, then committed and executed it fully",
        themes: ["disagree-and-commit", "maturity", "teamwork"],
        situation: "",
        task: "",
        action: "",
        result: "",
      },
    ],
    units: [
      { type: "story", front: "Tell me about a time you disagreed with a decision but committed to it anyway.", back: "(Recall your STAR story cold: how you voiced dissent with evidence, how the decision went against you, how you committed fully without sabotage, and the outcome. Then reveal and grade.)" },
      { type: "concept", front: "What does 'disagree and commit' actually test?", back: "That you can argue your case clearly, then back the chosen path wholeheartedly — executing it as your own without resentment, slow-walking, or 'I told you so'. Emotional maturity over being right." },
    ],
    exercises: [
      {
        kind: "behavioral",
        slug: "behavioral-disagree-and-commit-drill",
        title: "Disagree-and-commit story — deliver to a senior bar",
        promptMarkdown:
          "Answer: \"Tell me about a time you disagreed with a decision but committed to it.\" Show your evidence-based dissent, that the decision went against you, how you committed and executed fully, and the outcome. Write it as STAR, then grade it via the clipboard story grader.",
        estimateMinutes: 15,
      },
    ],
  },
  {
    slug: "behavioral-underperformance",
    name: "Dealing with Underperformance",
    moduleSlug: "behavioral-senior-themes",
    description: "Addressing a struggling teammate directly and humanely.",
    lesson: {
      bodyMarkdown:
        "Whether or not you're a manager, seniors are expected to **address performance and behavior problems** rather than route around them. The interviewer wants directness *with* empathy: how you **noticed the problem**, gave **specific, timely, private feedback** (behavior and impact, not character), tried to **diagnose the root cause** (skill gap, unclear expectations, personal situation, wrong role), set clear expectations and supported improvement, and **followed through** — including the hard ending if it didn't improve. Strong stories show you didn't avoid the conversation, didn't make it personal, and balanced the individual's dignity against the team's needs. Acceptable endings vary: a turnaround, a role change, or a respectful exit — what matters is that you **acted, fairly and early**.",
      pitfallsMarkdown: "- Avoiding the conversation and silently absorbing/working around the gap.\n- Feedback about the person's character instead of specific behavior + impact.\n- No attempt to diagnose root cause or offer support.\n- No follow-through — vague feedback then nothing changes.",
    },
    stories: [
      {
        title: "Addressed a teammate whose performance was hurting the team",
        themes: ["feedback", "performance", "directness"],
        situation: "",
        task: "",
        action: "",
        result: "",
      },
    ],
    units: [
      { type: "story", front: "Tell me about a time you dealt with an underperforming teammate.", back: "(Recall your STAR story cold: how you noticed it, the specific private feedback you gave, the root cause you diagnosed, the support and follow-through, and the outcome. Then reveal and grade.)" },
      { type: "concept", front: "How do you give performance feedback well?", back: "Specific, timely, private; about behavior and impact, not character. Diagnose the root cause, set clear expectations, offer support, and follow through — including the hard ending if needed." },
    ],
    exercises: [
      {
        kind: "behavioral",
        slug: "behavioral-underperformance-drill",
        title: "Underperformance story — deliver to a senior bar",
        promptMarkdown:
          "Answer: \"Tell me about a time you had to address a teammate's underperformance.\" Show how you raised it, the specific behavior-and-impact feedback, the root cause and support, and how you followed through. Write it as STAR, then grade it via the clipboard story grader.",
        estimateMinutes: 15,
      },
    ],
  },
]

export const behavioralTrack: SeedTrack = {
  slug: "behavioral",
  name: "Behavioral Interviews",
  kind: "mastery",
  blurb: "STAR stories: leadership, conflict, scope, impact, failure.",
  modules: [
    { slug: "behavioral-foundations", name: "Foundations", phase: "foundations" },
    { slug: "behavioral-themes", name: "Story Themes", phase: "foundations" },
    { slug: "behavioral-senior-themes", name: "Senior Themes", phase: "intermediate" },
  ],
  competencies: attachResources(behavioralCompetencies, behavioralResources),
}
