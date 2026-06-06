/**
 * Behavioral track (PRD v3 §05 track 7, §09). STAR stories are both authored
 * content AND FSRS cards (type='story') — recall the story cold, then check
 * structure/impact, grade, reschedule (PRD §09). The clipboard story grader
 * scores the recalled telling. Seeded with theme scaffolds the user fills in.
 */
import type { SeedCompetency, SeedTrack } from "../shape"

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
]

export const behavioralTrack: SeedTrack = {
  slug: "behavioral",
  name: "Behavioral Interviews",
  kind: "mastery",
  blurb: "STAR stories: leadership, conflict, scope, impact, failure.",
  modules: [
    { slug: "behavioral-foundations", name: "Foundations", phase: "foundations" },
    { slug: "behavioral-themes", name: "Story Themes", phase: "foundations" },
  ],
  competencies: behavioralCompetencies,
}
