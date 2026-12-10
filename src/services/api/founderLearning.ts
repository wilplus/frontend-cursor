/* -------------------------------------------------------------------------- */
/*  The founder's pace panel (founder 2026-09-30; ML-4). The research screen   */
/*  is gone (N778). Its golden set stays on the backend, where the weekly     */
/*  job and the training pass still read it. Thin fetches over the BFF:       */
/*                                                                            */
/*    GET  /api/v2/admin/learning/ledger            the ledger, weeks, pace,   */
/*                                                  gaps, the jar's evaluation */
/*    POST /api/v2/admin/learning/weekly/run        run the weekly job now     */
/* -------------------------------------------------------------------------- */

import { mapGapView, mapLedgerWeek, mapPaceRow, type GapView, type LedgerWeek, type PaceRow } from "@/lib/founder/pace";
import { mapExerciseJar, mapJarEvaluation, type ExerciseJar, type JarEvaluation } from "@/lib/founder/jar";
import { codedCall, type CodedResult } from "@/lib/api/bffCall";

export type FounderResult<T> = CodedResult<T>;

const call = <T,>(path: string, init: RequestInit, pick: (body: Record<string, unknown>) => T) =>
  codedCall(path, { cache: "no-store", credentials: "include", ...init }, pick);

export interface LedgerRead {
  ledger: Record<string, unknown>;
  weeks: LedgerWeek[];
  pace: PaceRow[];
  gaps: GapView | null;
  /** The jar, per exercise (B8, C9, E9): the ledger's own `exercise_jar`.
   *  null when the ledger carries none. */
  jar: ExerciseJar | null;
  /** The jar's evaluation, sealed or two piles: the route's top-level
   *  `jar_evaluation`. null until the backend serves it. */
  jarEvaluation: JarEvaluation | null;
}

export interface WeeklyRun {
  weekStart: string | null;
  readyCues: string[];
  unavailable: string[];
}

export const founderLearning = {
  ledger: () =>
    call("/api/v2/admin/learning/ledger", { method: "GET" }, (b): LedgerRead => {
      const ledger = (b.ledger && typeof b.ledger === "object" ? b.ledger : {}) as Record<string, unknown>;
      return {
        ledger,
        weeks: (Array.isArray(b.weeks) ? b.weeks : []).map(mapLedgerWeek).filter((w): w is LedgerWeek => w !== null),
        pace: (Array.isArray(b.pace) ? b.pace : []).map(mapPaceRow).filter((p): p is PaceRow => p !== null),
        gaps: mapGapView(b.gaps),
        jar: mapExerciseJar(ledger.exercise_jar),
        jarEvaluation: mapJarEvaluation(b.jar_evaluation),
      };
    }),
  runWeekly: () =>
    call("/api/v2/admin/learning/weekly/run", { method: "POST" }, (b): WeeklyRun => ({
      weekStart: typeof b.week_start === "string" ? b.week_start : null,
      readyCues: Array.isArray(b.ready_cues) ? b.ready_cues.map(String) : [],
      unavailable: Array.isArray(b.unavailable) ? b.unavailable.map(String) : [],
    })),
};
