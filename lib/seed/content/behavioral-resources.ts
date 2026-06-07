import type { SeedResource } from "../shape"

/**
 * Curated "Go deeper" resources for the Behavioral and signal (resume /
 * networking / mock) competencies, keyed by competency slug. Behavioral content
 * online is mostly low-quality SEO, so this set is deliberately small and only
 * includes verified, reputable sources (Amazon's official LP page, Will Larson,
 * StaffEng, interviewing.io, MIT/Harvard, Levels.fyi). Every URL is hand-verified.
 *
 * Keys are the COMPETENCY slugs (not the `-drill` exercise slugs) — the lesson,
 * where resources surface, lives on the competency.
 */
export const behavioralResources: Record<string, SeedResource[]> = {
  "behavioral-star-method": [
    { kind: "article", label: "MIT CAPD — The STAR Method for Behavioral Interviews", url: "https://capd.mit.edu/resources/the-star-method-for-behavioral-interviews/" },
    { kind: "article", label: "interviewing.io — How SWE behavioral interviews are evaluated at Meta", url: "https://interviewing.io/blog/how-software-engineering-behavioral-interviews-are-evaluated-meta" },
  ],
  "behavioral-conflict": [
    { kind: "article", label: "GreatFrontEnd — Collaboration & conflict-resolution questions", url: "https://www.greatfrontend.com/behavioral-interview-playbook/collaboration" },
  ],
  "behavioral-leadership": [
    { kind: "article", label: "StaffEng — Operating at Staff", url: "https://staffeng.com/guides/operating-at-staff/" },
    { kind: "article", label: "interviewing.io — How behavioral signals are evaluated by level (Meta)", url: "https://interviewing.io/blog/how-software-engineering-behavioral-interviews-are-evaluated-meta" },
  ],
  "behavioral-failure": [
    { kind: "article", label: "GreatFrontEnd — Growth-mindset (failure & learning) questions", url: "https://www.greatfrontend.com/behavioral-interview-playbook/growth-mindset" },
  ],
  "behavioral-ambiguity": [
    { kind: "article", label: "Will Larson (lethain.com) — Navigating ambiguity", url: "https://lethain.com/navigating-ambiguity/" },
    { kind: "article", label: "GreatFrontEnd — Problem-solving & decision-making questions", url: "https://www.greatfrontend.com/behavioral-interview-playbook/problem-solving" },
  ],
  "behavioral-mentorship": [
    { kind: "article", label: "Lara Hogan — Mentorship & Sponsorship", url: "https://larahogan.me/sponsors/" },
    { kind: "article", label: "LeadDev — Mentor, coach, sponsor: developing engineers", url: "https://leaddev.com/mentoring-coaching-feedback/mentor-coach-sponsor-guide-developing-engineers" },
  ],
  "behavioral-cross-team-influence": [
    { kind: "article", label: "Will Larson (lethain.com) — Navigating ambiguity (stakeholder mapping)", url: "https://lethain.com/navigating-ambiguity/" },
    { kind: "article", label: "GreatFrontEnd — Collaboration & stakeholder management", url: "https://www.greatfrontend.com/behavioral-interview-playbook/collaboration" },
  ],
  "behavioral-deadlines-prioritization": [
    { kind: "article", label: "GreatFrontEnd — Problem-solving (prioritizing under constraints)", url: "https://www.greatfrontend.com/behavioral-interview-playbook/problem-solving" },
    { kind: "article", label: "Will Larson (lethain.com) — Frameworks for decision-making", url: "https://lethain.com/frameworks-decision-making/" },
  ],
  "behavioral-disagree-and-commit": [
    { kind: "article", label: "Amazon — Official Leadership Principles (Have Backbone; Disagree & Commit)", url: "https://www.aboutamazon.com/about-us/leadership-principles" },
    { kind: "article", label: "interviewing.io — Amazon Leadership Principles interview guide", url: "https://interviewing.io/guides/amazon-leadership-principles" },
  ],
  "behavioral-underperformance": [
    { kind: "article", label: "LeadDev — Managing underperformance in engineering teams", url: "https://leaddev.com/skills-new-managers/managing-underperformance-engineering-teams" },
  ],

  // ── Signal tracks (resume / networking / mock) ────────────────────────────
  "resume-senior-bullets": [
    { kind: "article", label: "Harvard Career Services — Create a strong resume (action verbs + quantified impact)", url: "https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/" },
    { kind: "article", label: "Levels.fyi — Standard SWE level framework (scope & impact by level)", url: "https://www.levels.fyi/blog/swe-level-framework.html" },
  ],
  "networking-referral-pipeline": [
    { kind: "article", label: "Exponent — A comprehensive guide to getting a tech-job referral", url: "https://www.tryexponent.com/blog/guide-to-tech-job-employee-referral" },
  ],
  "mock-full-loop": [
    { kind: "video", label: "interviewing.io — Recorded mock interviews with FAANG engineers", url: "https://interviewing.io/mocks" },
    { kind: "article", label: "interviewing.io — How SWE behavioral interviews are evaluated at Meta", url: "https://interviewing.io/blog/how-software-engineering-behavioral-interviews-are-evaluated-meta" },
  ],
}
