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
