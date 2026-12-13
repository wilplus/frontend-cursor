/* The fragment handles on the AI review (founder 2026-12-10). The fragment
   opens on the moment picker's clip. A handle cannot cross the other, and
   the two stay at least 0.2s apart. */

export type FragmentRange = { from: number; to: number };

export const REVIEW_LABELS = ["breath/pause", "hard word", "searching", "can't tell"] as const;

export type ReviewLabel = (typeof REVIEW_LABELS)[number];
export type ReviewedFragment = { id: string; range: FragmentRange; label: ReviewLabel };

/** How an answer is kept. The screen keeps the words above. "can't tell" stays those words (N785). */
export const CAUSE_CODE: Record<ReviewLabel, string> = {
  "breath/pause": "breath_and_pause",
  "hard word": "hard_word",
  searching: "searching",
  "can't tell": "can't tell",
};

export function causeLabel(code: string | null): ReviewLabel | null {
  if (code === "breath_and_pause") return "breath/pause";
  if (code === "hard_word") return "hard word";
  if (code === "searching") return "searching";
  if (code === "can't tell") return "can't tell";
  return null;
}

/** 41000 → "0:41". A recording's length and a moment's place use this. */
export function clock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function trimFragment(
  handle: "start" | "end",
  seconds: number,
  range: FragmentRange,
  duration: number,
): FragmentRange {
  if (handle === "start") {
    return {
      from: Math.max(0, Math.min(seconds, (Math.round(range.to * 1000) - 200) / 1000)),
      to: range.to,
    };
  }
  return {
    from: range.from,
    to: Math.min(duration, Math.max(seconds, (Math.round(range.from * 1000) + 200) / 1000)),
  };
}

/** Approved samples. A moment with no stored draft keeps these (N784, N785). */
export const SAMPLE_WILL = {
  breathCoaching: "Take a breath before this line.",
  breathRephrase: "We doubled the team. Last year.",
  breathPraise: "You left the gap.",
  hardCoaching: "Say it slower, every sound clear.",
  hardPraise: "You landed the word.",
  searchCoaching: "Start with 'growth'.",
  searchRephrase: "We doubled the team.",
  searchPraise: "You found the line.",
} as const;

/** The hard-word rephrase is the sentence with the easier word in it. */
export function hardWordRephrase(word: string): string {
  return `Last year we doubled the team through ${word.trim()}.`;
}

export type WriterKind = "coaching" | "rephrase" | "praise" | "easier";

export type WriterCard = { kind: WriterKind; text: string };

export type KeptPair = { heading: string; text: string };

export function cardHeading(kind: WriterKind): string {
  if (kind === "rephrase") return "Rephrase";
  if (kind === "praise") return "Praise";
  if (kind === "easier") return "Easier word";
  return "Coaching";
}

/** The first cards for a cause. Unclear and "can't tell" have none. Hard word starts at the check. */
export function openingCards(cause: string): WriterCard[] {
  if (cause === "breath/pause") {
    return [
      { kind: "coaching", text: SAMPLE_WILL.breathCoaching },
      { kind: "rephrase", text: SAMPLE_WILL.breathRephrase },
      { kind: "praise", text: SAMPLE_WILL.breathPraise },
    ];
  }
  if (cause === "searching") {
    return [
      { kind: "coaching", text: SAMPLE_WILL.searchCoaching },
      { kind: "rephrase", text: SAMPLE_WILL.searchRephrase },
      { kind: "praise", text: SAMPLE_WILL.searchPraise },
    ];
  }
  if (cause === "hard word") return [{ kind: "easier", text: "none" }];
  return [];
}

/** A typed easier word opens Rephrase, then Coaching, then Praise. Otherwise Coaching, then Praise. */
export function cardsAfterEasierWord(word: string): WriterCard[] {
  const typed = word.trim();
  const wrote = typed !== "" && typed !== "none";
  return wrote
    ? [
      { kind: "rephrase", text: hardWordRephrase(typed) },
      { kind: "coaching", text: SAMPLE_WILL.hardCoaching },
      { kind: "praise", text: SAMPLE_WILL.hardPraise },
    ]
    : [
      { kind: "coaching", text: SAMPLE_WILL.hardCoaching },
      { kind: "praise", text: SAMPLE_WILL.hardPraise },
    ];
}

/** An easier-word box still reading "none" is not an edit. */
export function cardWasEdited(kind: WriterKind, sample: string, text: string): boolean {
  const value = text.trim();
  if (kind === "easier") return value !== "" && value !== "none";
  return value !== sample.trim();
}

/** 1.3 → "0:01.3". The fragment screen joins two of these with an en dash. */
export function fragmentStamp(seconds: number): string {
  const ms = Math.round(Math.max(0, seconds) * 1000);
  const minutes = Math.floor(ms / 60000);
  const whole = Math.floor(ms / 1000) % 60;
  const fraction = String(ms % 1000).padStart(3, "0").replace(/0{1,2}$/, "");
  return `${minutes}:${String(whole).padStart(2, "0")}.${fraction}`;
}
