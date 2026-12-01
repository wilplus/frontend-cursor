export const EVAL_SUITES = ["coach_replies", "moment_picker", "intervention_picker"] as const;
export type EvalSuite = (typeof EVAL_SUITES)[number];
export type EvalLanguage = "en" | "pl";
type Outcome = "pass" | "fail" | "unscored";

type EvalCase = {
  id: string;
  language: EvalLanguage;
  description: string;
  outcome: Outcome;
  output: string;
};

export type EvalReport = {
  version: string;
  cohort: "golden" | "held_out";
  suite: EvalSuite;
  dataset: string;
  cases: EvalCase[];
};

function isCase(value: unknown): value is EvalCase {
  if (!value || typeof value !== "object") return false;
  const { id, language, description, outcome, output } = value as Partial<EvalCase>;
  return typeof id === "string" && id.length > 0 && ["en", "pl"].includes(language ?? "") &&
    typeof description === "string" && ["pass", "fail", "unscored"].includes(outcome ?? "") &&
    typeof output === "string";
}

export async function readEvalReport(file: File): Promise<EvalReport> {
  if (file.size > 1_000_000) throw new Error("Report is too large");
  const report: Partial<EvalReport> | null = JSON.parse(await file.text());
  if (!report || typeof report.version !== "string" || !report.version.trim() ||
    (report.cohort !== "golden" && report.cohort !== "held_out") ||
    !report.suite || !EVAL_SUITES.includes(report.suite) ||
    typeof report.dataset !== "string" || !report.dataset.trim() ||
    !Array.isArray(report.cases) || !report.cases.length || !report.cases.every(isCase) ||
    new Set(report.cases.map(({ id }) => id)).size !== report.cases.length) {
    throw new Error("Invalid evaluation report");
  }
  return report as EvalReport;
}

export function compareEvalReports(
  current: EvalReport, candidate: EvalReport, suite: EvalSuite, language: EvalLanguage | "both",
) {
  if (current.suite !== suite || candidate.suite !== suite ||
    current.cohort !== candidate.cohort ||
    current.dataset !== candidate.dataset || current.version === candidate.version ||
    current.cases.length !== candidate.cases.length) return null;

  const candidates = new Map(candidate.cases.map((row) => [row.id, row]));
  const result = [];
  for (const baseline of current.cases) {
    const proposed = candidates.get(baseline.id);
    if (!proposed || proposed.language !== baseline.language) return null;
    if (language === "both" || baseline.language === language) result.push({ baseline, proposed });
  }
  return result.length ? result : null;
}
