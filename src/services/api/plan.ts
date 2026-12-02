import type { FirstTakeSlide } from "@/lib/willab/firstTake";

// Legacy Plan state used by the Take check-in. N739 removed Plan requests.

export type PlanStep =
  | "deadline"
  | "why"
  | "followup"
  /** Will has asked for the plan's own yes and waits for it (N211). */
  | "consent"
  | "stress"
  | "ready"
  | "kickoff"
  | "summary"
  | "done"
  | "how_it_went"
  | "whats_next"
  | "same_event";

export type PlanCall = { starts_at: string; text: string; short: string } | null;

/** The plan's bar wherever it shows (backend `plan.bar`, N564 item 3): the
 *  level's name and its four marks, the done ones filled; which of the
 *  plan's three levels. Never points, a score or a percentage (Never 1). */
export type PlanBarData = {
  level: string;
  level_name: string;
  marks: number;
  of: number;
  level_n: number;
  levels: number;
};

export type Plan = {
  id: string;
  status: "asking" | "active" | "ending" | "ended" | "replaced";
  step: PlanStep;
  /** ISO date: the talk's date, only for someone preparing a talk (backend
   *  N564 item 6); null for everyone else. */
  deadline: string | null;
  /** The day was the app's, not the speaker's ("No date yet"'s two months,
   *  a first Take with no day heard, a join link's "No"): never shown as
   *  theirs (backend N631). */
  deadline_given?: boolean;
  /** Is the speaker preparing a talk with a date? */
  talk?: boolean;
  /** "Sat 14 Nov". */
  deadline_short: string | null;
  /** "14 November". */
  deadline_day: string | null;
  /** Twelve: three levels of four Takes (backend N564 item 2). */
  total: number;
  /** Practices done since the plan began. */
  done: number;
  level: string | null;
  level_name: string | null;
  /** The plan's bar: the level's name and its four marks (backend N564
   *  item 3); null before the plan has a level. */
  bar?: PlanBarData | null;
  pace_week: boolean;
  key_line: string | null;
  why_line: string | null;
  /** The key line's recording, for "How you said it". */
  key_answer_id: string | null;
  calls: { kickoff: PlanCall; summary: PlanCall };
  /** Has the plan's first Take been recorded? */
  first_take_done: boolean;
  topic: string | null;
  /** A new event's plan, waiting for the next Take before its questions; or
   *  a new speaker's, after a Take recorded first, until that Take's walk
   *  (backend N262). */
  waiting: boolean;
  /** The speaker is being onboarded: the questions, then a new speaker's plan
   *  until the first Take. The principles wait meanwhile (backend N243). */
  onboarding?: boolean;
  /** The plan's own yes (backend N211): "granted" while its switch is off. */
  consent?: "granted" | "declined" | "unanswered";
  /** The first Take is the onboarding (backend N401, behind the ring row
   *  `first_take`): true while the plan waits for that Take, with its five
   *  slides; the bar's middle is then "Start your first recording". */
  first_take?: boolean;
  first_take_slides?: FirstTakeSlide[] | null;
  /** The speaking way in while Take 1 is processed (backend N572, N573,
   *  N592; `services/way_in.py`), once it has begun; null before. */
  way_in?: WayInView | null;
};

/** The way in as the app draws it (backend `way_in.view`). */
export type WayInView = {
  /** The beat that waits for an answer: "profile", "choice", "talk_date",
   *  "share", "agreement", or null. */
  asking: string | null;
  done: string[];
  chosen: string[] | null;
  talk_date: string | null;
  walk_ready: boolean;
  walk_done: boolean;
  /** "Record Take 2" may be tapped: the walk is done (N592 item 3). */
  record_next: boolean;
};

/* The plan as last read, for the screens outside the Lounge: the recording
   screens ask whether "How do you feel?" comes before this Take (D4). */
let lastPlan: Plan | null = null;

export function rememberPlan(plan: Plan | null): void {
  lastPlan = plan;
}

/** "How do you feel?" may be asked: always for a speaker without a plan
 *  (backend N215), and with a plan only after its own yes (D5; backend N211,
 *  N217). A plan from before the yes existed reads as granted. */
export function feelingsAllowed(): boolean {
  return lastPlan === null || lastPlan.consent === undefined || lastPlan.consent === "granted";
}

/** Before any Take but a plan's first, "How do you feel?" with a Skip (D4;
 *  backend N151, N178): once the plan's first Take is recorded, and only
 *  after the plan's own yes. */
export function feelingsDue(): boolean {
  return lastPlan !== null && lastPlan.status === "active" && lastPlan.first_take_done && feelingsAllowed();
}
