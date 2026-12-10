/* The fragment handles on the AI review (founder 2026-12-10). The fragment
   opens on the moment picker's clip. A handle cannot cross the other, and
   the two stay at least 0.2s apart. */

export type FragmentRange = { from: number; to: number };

export const REVIEW_LABELS = ["breath/pause", "hard word", "searching"] as const;

export type ReviewLabel = (typeof REVIEW_LABELS)[number];

/** How an answer is kept. The screen keeps the three words above. */
export const CAUSE_CODE: Record<ReviewLabel, string> = {
  "breath/pause": "breath_and_pause",
  "hard word": "hard_word",
  searching: "searching",
};

export function causeLabel(code: string | null): ReviewLabel | null {
  if (code === "breath_and_pause") return "breath/pause";
  if (code === "hard_word") return "hard word";
  if (code === "searching") return "searching";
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
      from: Math.max(0, Math.min(seconds, Number((range.to - 0.2).toFixed(2)))),
      to: range.to,
    };
  }
  return {
    from: range.from,
    to: Math.min(duration, Math.max(seconds, Number((range.from + 0.2).toFixed(2)))),
  };
}

/** Sample lines until pairs are kept. P4 writes `feedback_pairs`. */
export const SAMPLE_WILL = {
  breathSays: "Take a breath before this line.",
  breathWrote: "We doubled the team. Last year.",
  breathPraise: "You left the gap.",
  hardWrote: "Use a simpler word here.",
  hardSays: "Say it slower, every sound clear.",
  hardPraise: "You landed the word.",
  searchSays: "A helper word for this spot.",
  searchWrote: "A simpler sentence.",
  searchPraise: "You found the line.",
} as const;

export type WriterKind = "says" | "wrote" | "easier";

export type WriterCard = { kind: WriterKind; text: string };

export type KeptPair = { heading: string; text: string };

export function cardHeading(kind: WriterKind): string {
  if (kind === "wrote") return "Will wrote";
  if (kind === "easier") return "Easier word";
  return "Will says";
}

/** The first cards for a cause. Unclear has none. Hard word starts at the check. */
export function openingCards(cause: string): WriterCard[] {
  if (cause === "breath/pause") {
    return [
      { kind: "says", text: SAMPLE_WILL.breathSays },
      { kind: "wrote", text: SAMPLE_WILL.breathWrote },
      { kind: "says", text: SAMPLE_WILL.breathPraise },
    ];
  }
  if (cause === "searching") {
    return [
      { kind: "says", text: SAMPLE_WILL.searchSays },
      { kind: "wrote", text: SAMPLE_WILL.searchWrote },
      { kind: "says", text: SAMPLE_WILL.searchPraise },
    ];
  }
  if (cause === "hard word") return [{ kind: "easier", text: "none" }];
  return [];
}

/** After the easier-word check: a word leads to Rephrase, otherwise Coaching, then Praise. */
export function cardsAfterEasierWord(word: string): WriterCard[] {
  const typed = word.trim();
  const wrote = typed !== "" && typed !== "none";
  return wrote
    ? [
      { kind: "wrote", text: SAMPLE_WILL.hardWrote },
      { kind: "says", text: SAMPLE_WILL.hardPraise },
    ]
    : [
      { kind: "says", text: SAMPLE_WILL.hardSays },
      { kind: "says", text: SAMPLE_WILL.hardPraise },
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
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const rest = safe - mins * 60;
  let whole = Math.floor(rest + 1e-9);
  let tenth = Math.round((rest - whole) * 10);
  if (tenth === 10) {
    whole += 1;
    tenth = 0;
  }
  return `${mins}:${String(whole).padStart(2, "0")}.${tenth}`;
}
