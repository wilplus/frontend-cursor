/*
STORY    As a reviewer, I want to compare model versions on the same cases
         and language so missing evidence does not look like a model win.
OUTCOME  The report pairs matching cases and refuses incomplete comparisons.
PROVES   Only the requested language is shown and unscored stays unscored.
*/
import { describe, expect, it } from "vitest";
import { compareEvalReports, readEvalReport, type EvalReport } from "./evalReports";

const current: EvalReport = {
  version: "current", suite: "coach_replies", cohort: "golden", dataset: "fixed-case-set",
  cases: [
    { id: "en", language: "en", description: "Exact clip", outcome: "fail", output: "Old clip" },
    { id: "pl", language: "pl", description: "Bieżący fragment", outcome: "pass", output: "Ten fragment" },
  ],
};
const candidate: EvalReport = {
  ...current, version: "candidate",
  cases: [current.cases[1], { ...current.cases[0], outcome: "unscored", output: "" }],
};

describe("developer evaluation comparisons", () => {
  it("aligns cases by ID and language while preserving unscored outcomes", () => {
    const rows = compareEvalReports(current, candidate, "coach_replies", "en");
    expect(rows).toEqual([{ baseline: current.cases[0], proposed: candidate.cases[1] }]);
  });
  it("refuses a different dataset, a different suite or a missing case", () => {
    expect(compareEvalReports(current, { ...candidate, dataset: "other" }, "coach_replies", "both")).toBeNull();
    expect(compareEvalReports(current, candidate, "moment_picker", "both")).toBeNull();
    expect(compareEvalReports(current, { ...candidate, cases: candidate.cases.slice(1) }, "coach_replies", "both")).toBeNull();
  });
  it("reads a completed report and refuses duplicate case identities", async () => {
    const file = (value: EvalReport) => ({ size: 100, text: async () => JSON.stringify(value) }) as File;
    await expect(readEvalReport(file(current))).resolves.toEqual(current);
    await expect(readEvalReport(file({ ...current, cases: [current.cases[0], current.cases[0]] }))).rejects.toThrow();
  });
});
