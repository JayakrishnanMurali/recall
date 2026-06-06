/**
 * Builds the strict LLM judge prompts copied to the clipboard (PRD §05). The
 * prompts deliberately forbid the model from revealing or improving the
 * solution — they only judge soundness — so Recall stays AI-free while still
 * getting a rigorous second opinion.
 */

/** Strip HTML to readable plain text for embedding in a prompt. */
function htmlToText(html: string | null | undefined): string {
  if (!html) return ""
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export function buildApproachPrompt(input: {
  title: string
  difficulty: string
  descriptionHtml?: string
  approach: string
  invariant: string
}): string {
  return `# ROLE
You are a strict interview coach. Judge ONLY whether the candidate's approach is
correct and complete. DO NOT reveal, write, hint, or improve any solution. DO NOT
give the algorithm if they are wrong — only say WHAT is unsound, not how to fix it.

# PROBLEM
${input.title} (${input.difficulty})
${htmlToText(input.descriptionHtml)}

# CANDIDATE APPROACH
${input.approach || "(empty)"}
Stated invariant: ${input.invariant || "(none)"}

# OUTPUT — return ONLY this JSON, nothing else
{ "sound": true|false, "gap": "one sentence: the flaw, or empty if sound" }`
}

export function buildComplexityPrompt(input: {
  title: string
  code: string
  claimedTime: string
  claimedSpace: string
}): string {
  return `# ROLE
You are a strict complexity checker. Compare the candidate's claimed time/space
complexity against their code. DO NOT rewrite or improve the code. Only verify.

# PROBLEM ${input.title}
# CODE
${input.code}
# CANDIDATE CLAIM time=${input.claimedTime || "?"}  space=${input.claimedSpace || "?"}

# OUTPUT — return ONLY this JSON
{ "time_ok": true|false, "space_ok": true|false,
  "actual_time": "O(...)", "actual_space": "O(...)" }`
}

export function buildTemplatePrompt(input: {
  patternName: string
  code: string
}): string {
  return `# ROLE
You are a strict interview coach checking muscle memory. The candidate is writing
the **${input.patternName}** pattern's canonical template/skeleton FROM MEMORY.
Judge whether their skeleton is structurally correct and complete for this pattern.
DO NOT rewrite it — only say WHAT structural piece is missing or wrong.

# CANDIDATE'S BLIND ATTEMPT
${input.code || "(empty)"}

# OUTPUT — return ONLY this JSON, nothing else
{ "sound": true|false, "gap": "one sentence: the missing/wrong piece, or empty if correct" }`
}

/**
 * Frontend / general system-design grader (PRD v3 §04). Scores six senior-bar
 * dimensions and names the single highest-leverage gap. Same strict
 * judge-don't-solve contract — the model never designs it for the candidate.
 */
export function buildDesignPrompt(input: {
  title: string
  prompt: string
  constraints?: string
  answer: string
}): string {
  return `# ROLE
You are a strict staff-level interviewer at a top company. Score the candidate's
SYSTEM DESIGN answer. DO NOT design it for them or reveal a model answer. Only
judge, and name the single highest-leverage gap.

# PROMPT
${input.title}
${input.prompt || "(see title)"}

# CONSTRAINTS / SCALE
${input.constraints || "(none specified)"}

# CANDIDATE ANSWER
${input.answer || "(empty)"}

# OUTPUT — return ONLY this JSON, nothing else
{ "scores": { "requirements": 0-5, "componentModel": 0-5, "dataFlow": 0-5,
  "tradeoffs": 0-5, "performance": 0-5, "scale": 0-5 },
  "verdict": "no-hire|lean-no|lean-hire|hire|strong-hire",
  "biggest_gap": "one sentence" }`
}

/**
 * Behavioral STAR-story grader (PRD v3 §04). Scores the recalled telling for a
 * senior bar across five dimensions and names the weakest one — trains the story
 * without flattering it. Never rewrites the story.
 */
export function buildStoryPrompt(input: {
  title: string
  themes?: string[]
  situation: string
  task: string
  action: string
  result: string
}): string {
  const themes = input.themes?.length ? input.themes.join(", ") : "(none tagged)"
  return `# ROLE
You are a strict staff-level interviewer scoring a BEHAVIORAL answer for a senior
bar. DO NOT rewrite or improve the story. Only judge structure, scope, impact,
ownership and conflict — and name the single weakest dimension.

# STORY
${input.title} · themes: ${themes}
Situation: ${input.situation || "(empty)"}
Task: ${input.task || "(empty)"}
Action: ${input.action || "(empty)"}
Result: ${input.result || "(empty)"}

# OUTPUT — return ONLY this JSON, nothing else
{ "scores": { "structure": 0-5, "scope": 0-5, "impact": 0-5,
  "ownership": 0-5, "conflict": 0-5 },
  "verdict": "no-hire|lean-no|lean-hire|hire|strong-hire",
  "biggest_gap": "one sentence: the weakest dimension" }`
}

/**
 * From-memory explanation grader (PRD v3 §04) for the internals tracks (JS /
 * React / Browser). Grades a recalled explanation of how something works for
 * correctness and depth without supplying the answer.
 */
export function buildExplanationPrompt(input: {
  title: string
  prompt: string
  answer: string
}): string {
  return `# ROLE
You are a strict staff-level interviewer. Grade the candidate's FROM-MEMORY
explanation of how the topic below works, for CORRECTNESS and DEPTH. DO NOT teach
it, correct it, or supply the right answer — only judge, and name the single
biggest gap or misconception.

# TOPIC
${input.title}
${input.prompt || "(explain the topic above)"}

# CANDIDATE EXPLANATION
${input.answer || "(empty)"}

# OUTPUT — return ONLY this JSON, nothing else
{ "scores": { "correctness": 0-5, "depth": 0-5, "completeness": 0-5 },
  "verdict": "no-hire|lean-no|lean-hire|hire|strong-hire",
  "biggest_gap": "one sentence" }`
}

/** Tolerantly parse the first JSON object out of a pasted LLM reply. */
export function parseVerdictJson<T>(raw: string): T | null {
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    return JSON.parse(match[0]) as T
  } catch {
    return null
  }
}
