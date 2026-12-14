import type { AiFragment, Bounds, Scan } from "./aiPage";
import { CAUSE_CODE, type ReviewLabel } from "./momentReview";

export function quote(scan: Scan | null, part: Bounds) {
  return scan?.words.filter(w => w.start_ms < part.end_ms && w.end_ms > part.start_ms)
    .map(w => w.text).join(" ").slice(0, 500) || undefined;
}

export type Kind = "coaching" | "rephrase";

export function assignCause(part: AiFragment, label: ReviewLabel | null): AiFragment {
  const cause = label ? CAUSE_CODE[label] : "can't tell";
  if (part.cause === cause && part.kind && part.kind !== "skip") return part;
  return { ...part, cause, kind: undefined, draft: undefined, comment: "", intervention_id: undefined };
}

export function normalize(part: AiFragment): AiFragment {
  if (part.kind) return part;
  return { ...part, comment: part.comment ?? "", kind: part.comment ? "coaching" : "skip",
    intervention_id: part.comment ? crypto.randomUUID() : undefined, draft: "" };
}

// Compare final decisions inside this moment only. Drafts stay on their own fragments.
export function interventionIdFor(parts: AiFragment[], current: AiFragment) {
  const others = parts.filter(p => p.id !== current.id && p.intervention_id && p.kind !== "skip");
  const same = others.find(p => p.cause === current.cause && p.kind === current.kind &&
    p.comment.trim() === current.comment.trim());
  if (same) return same.intervention_id;
  // Editing either member of a group must leave all the other members untouched.
  if (current.intervention_id && !others.some(p => p.intervention_id === current.intervention_id))
    return current.intervention_id;
  return crypto.randomUUID();
}

export function replacePart(parts: AiFragment[], part: AiFragment) {
  return [...parts.filter(x => x.id !== part.id), part].sort((a,b) => a.start_ms-b.start_ms || a.end_ms-b.end_ms);
}
