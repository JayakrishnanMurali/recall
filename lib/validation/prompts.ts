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
