"use client";

import { useRef, useState } from "react";
import PickerCheck from "@/components/willab/chats/training/PickerCheck";
import { EVAL_SUITES, compareEvalReports, readEvalReport, type EvalLanguage, type EvalReport, type EvalSuite } from "./evalReports";

const LABELS = [["Coach replies", "Odpowiedzi trenera"], ["Moment Picker", "Moment Picker"],
  ["Intervention Picker", "Intervention Picker"]] as const;
type Side = "current" | "candidate";
type Selection = EvalLanguage | "both";

export default function AiEvals({ polish }: { polish: boolean }) {
  const [suite, setSuite] = useState<EvalSuite>("coach_replies");
  const [language, setLanguage] = useState<Selection>("both");
  const [reports, setReports] = useState<Partial<Record<Side, EvalReport>>>({});
  const [failed, setFailed] = useState<Partial<Record<Side, boolean>>>({});
  const [show, setShow] = useState(false);
  const reads = useRef({ current: 0, candidate: 0 });
  const { current, candidate } = reports;
  const comparison = show && current && candidate ? compareEvalReports(current, candidate, suite, language) : null;

  async function load(side: Side, file?: File) {
    const read = ++reads.current[side];
    setShow(false);
    setFailed((old) => ({ ...old, [side]: false }));
    setReports((old) => ({ ...old, [side]: undefined }));
    if (!file) return;
    try {
      const report = await readEvalReport(file);
      if (read === reads.current[side]) setReports((old) => ({ ...old, [side]: report }));
    } catch {
      if (read === reads.current[side]) setFailed((old) => ({ ...old, [side]: true }));
    }
  }

  return <section className="flex flex-col gap-5">
    <div className="flex flex-col gap-3">
      <h2 className="m-0 text-base font-semibold">{polish ? "Porównanie wersji" : "Version comparison"}</h2>
      <p className="m-0 text-sm text-muted-foreground">{polish ?
        "Wybierz dwa zapisane raporty z tego samego zestawu przypadków." :
        "Choose two completed reports from the same evaluation set."}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">{polish ? "Zestaw" : "Suite"}
          <select className="min-h-10 rounded-lg border border-border bg-background px-2" value={suite}
            onChange={(event) => { setShow(false); setSuite(event.target.value as EvalSuite); }}>
            {EVAL_SUITES.map((key, index) => <option key={key} value={key}>{LABELS[index][polish ? 1 : 0]}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">{polish ? "Język" : "Language"}
          <select className="min-h-10 rounded-lg border border-border bg-background px-2" value={language}
            onChange={(event) => { setShow(false); setLanguage(event.target.value as Selection); }}>
            <option value="both">{polish ? "Polski i angielski" : "Polish and English"}</option>
            <option value="pl">{polish ? "Polski" : "Polish"}</option>
            <option value="en">{polish ? "Angielski" : "English"}</option>
          </select>
        </label>
        {(["current", "candidate"] as const).map((side) => <label key={side} className="grid min-w-0 gap-1 text-sm">
          {side === "current" ? (polish ? "Obecny raport" : "Current report") : (polish ? "Nowy raport" : "Candidate report")}
          <input type="file" accept=".json,application/json" className="min-w-0 max-w-full"
            onChange={(event) => void load(side, event.target.files?.[0])} />
          {failed[side] ? <span role="alert" className="text-destructive">
            {polish ? "Nie można odczytać raportu." : "This report could not be read."}
          </span> : null}
        </label>)}
      </div>
      <button type="button" disabled={!current || !candidate} onClick={() => setShow(true)}
        className="min-h-10 self-start rounded-lg bg-foreground px-3 text-sm font-medium text-background disabled:opacity-50">
        {polish ? "Porównaj wersje" : "Compare versions"}
      </button>
      {show && !comparison ? <p role="alert" className="m-0 text-sm text-destructive">
        {polish ? "Raporty muszą zawierać te same przypadki i różne wersje." : "Reports must cover the same cases and use different versions."}
      </p> : null}
      {comparison && current && candidate ? <div className="divide-y divide-border border-y border-border">
        <p className="m-0 py-2 text-sm text-muted-foreground">{current.cohort === "held_out"
          ? (polish ? "Osobny zbiór testowy" : "Held-out set")
          : (polish ? "Zestaw regresji" : "Golden regression set")}</p>
        {comparison.map(({ baseline, proposed }) => <details key={baseline.id} className="py-2">
          <summary className="cursor-pointer text-sm">
            {baseline.description || baseline.id} · {outcome(proposed.outcome, polish)}
          </summary>
          <div className="grid gap-3 py-2 sm:grid-cols-2">
            <EvalOutput version={current.version} record={baseline} polish={polish} />
            <EvalOutput version={candidate.version} record={proposed} polish={polish} />
          </div>
        </details>)}
      </div> : null}
    </div>
    <div className="flex flex-col gap-2">
      <h2 className="m-0 text-base font-semibold">{polish ? "Decyzje Pickerów w aplikacji" : "Served Picker decisions"}</h2>
      <PickerCheck />
    </div>
  </section>;
}

function EvalOutput({ version, record, polish }: { version: string; record: EvalReport["cases"][number]; polish: boolean }) {
  return <div className="min-w-0 break-words text-sm">
    <strong>{version} · {outcome(record.outcome, polish)}</strong>
    <p className="whitespace-pre-wrap">{record.output}</p>
  </div>;
}

function outcome(value: "pass" | "fail" | "unscored", polish: boolean) {
  const copy = { pass: ["Pass", "OK"], fail: ["Needs review", "Do sprawdzenia"], unscored: ["Unscored", "Bez oceny"] };
  return copy[value][polish ? 1 : 0];
}
