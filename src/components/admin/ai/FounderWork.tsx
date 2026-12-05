"use client";

import { useEffect, useState } from "react";
import type { ReviewedRealTake } from "@/components/willab/chats/training/RealTakeDesk";
import { patternInput, patternRequest, speakingPatternPath } from "@/components/willab/chats/training/speakingPatterns";
import { choiceBubble } from "@/components/willab/chats/training/ui";

export const founderChatPath = speakingPatternPath + "/founder-chat";

type Gap = { before?: string; ms?: number; unavailable?: string };
export type PauseComparison = {
  word: string; demo_id: string | null; original: Gap; coach_demo: Gap; delta_ms?: number; unavailable?: string;
};
type Direction = "longer" | "shorter" | "equal";
export type WorkKind = "experiment" | "evaluation";
export type SavedWork = {
  id: string; kind: WorkKind; comparison_id: string; comparison: PauseComparison; title: string;
  reference: { take_id: string; review_id: string } | null; expected?: Direction; passed?: boolean;
};
type WorkPage = { items: SavedWork[]; next_offset: number | null };
const choice = (primary = false) => choiceBubble(primary) + " self-start";
const directions = (pl: boolean) => pl ? { longer: "Dłuższa", shorter: "Krótsza", equal: "Taka sama" }
  : { longer: "Longer", shorter: "Shorter", equal: "Equal" };
const savedLabel = (pl: boolean, kind: WorkKind) => kind === "experiment"
  ? (pl ? "Zapisano w Eksperymentach" : "Saved in Experiments")
  : (pl ? "Zapisano w Ewaluacjach" : "Saved in Evals");

export function PauseResult({ pl, result }: { pl: boolean; result: PauseComparison }) {
  const ms = (value: number) => new Intl.NumberFormat(pl ? "pl" : "en").format(value) + " ms";
  const timing = (gap: Gap) => gap.ms === undefined ? gap.unavailable : ms(gap.ms);
  const delta = result.delta_ms;
  const direction = delta === undefined || delta === 0 ? undefined : directions(pl)[delta > 0 ? "longer" : "shorter"].toLowerCase();
  return <div className="space-y-1">
    <p className="m-0 font-medium">{pl ? "Pauza po słowie" : "Pause after"} “{result.word}”</p>
    <dl className="m-0 text-sm">
      <div className="flex flex-wrap gap-x-2">
        <dt>{pl ? "Oryginał" : "Original"}</dt><dd className="m-0 font-medium">{timing(result.original)}</dd>
      </div>
      <div className="flex flex-wrap gap-x-2">
        <dt>{pl ? "Demonstracja trenera" : "Coach demo"}</dt><dd className="m-0 font-medium">{timing(result.coach_demo)}</dd>
      </div>
    </dl>
    {delta === 0 ? <p className="m-0 text-sm">{pl ? "Pauzy mają tę samą długość." : "The pauses are equal."}</p> : null}
    {delta !== undefined && direction ? <p className="m-0 text-sm">
      {pl ? "Pauza w demonstracji jest o" : "The coach demo is"} {ms(Math.abs(delta))} {direction}.
    </p> : null}
    {result.unavailable ? <p className="m-0 text-sm">{result.unavailable}</p> : null}
  </div>;
}

export function ComparePause({ pl, initialWord, demoId, disabled, submit }: {
  pl: boolean; initialWord: string; demoId: string; disabled: boolean; submit: (payload: object) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState(initialWord);
  return open ? <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
    event.preventDefault();
    if (await submit({ action: "compare", word, demo_id: demoId })) setOpen(false);
  }}>
    <label className="flex flex-col gap-1 text-sm">
      {pl ? "Słowo przed pauzą" : "Word before the pause"}
      <input className={patternInput} value={word} maxLength={80} onChange={(event) => setWord(event.target.value)} />
    </label>
    <button className={choice(true)} type="submit" disabled={disabled || !word.trim()}>{pl ? "Porównaj" : "Compare"}</button>
    <button className={choice()} type="button" disabled={disabled} onClick={() => setOpen(false)}>{pl ? "Anuluj" : "Cancel"}</button>
  </form> : <button className={choice()} type="button" disabled={disabled} onClick={() => setOpen(true)}>
    {pl ? "Porównaj pauzę" : "Compare a pause"}
  </button>;
}

function EvalResult({ pl, work }: { pl: boolean; work: SavedWork }) {
  return work.expected === undefined ? null : <p className="m-0 text-sm">
    {pl ? "Oczekiwana pauza w demonstracji" : "Expected demo pause"} · {directions(pl)[work.expected]} · {work.passed
      ? (pl ? "Zgodność" : "Matched")
      : (pl ? "Brak zgodności" : "Didn’t match")}
  </p>;
}

export function SaveComparison({ pl, id, result, activity, disabled, submit }: {
  pl: boolean; id: string; result: PauseComparison; activity: SavedWork[]; disabled: boolean;
  submit: (payload: object) => Promise<boolean>;
}) {
  const [settingEval, setSettingEval] = useState(false);
  const [expected, setExpected] = useState<Direction | "">("");
  const experiment = activity.find((work) => work.comparison_id === id && work.kind === "experiment");
  const evaluation = activity.find((work) => work.comparison_id === id && work.kind === "evaluation");
  return <div className="flex flex-wrap items-start gap-2">
    {experiment ? <span role="status" className="self-center text-sm">{savedLabel(pl, "experiment")}</span>
      : <button type="button" className={choice()} disabled={disabled}
        onClick={() => void submit({ action: "experiment", comparison_id: id })}>
        {pl ? "Zapisz eksperyment" : "Save experiment"}
      </button>}
    {evaluation ? <div role="status" className="self-center text-sm">
      <p className="m-0">{savedLabel(pl, "evaluation")}</p><EvalResult pl={pl} work={evaluation} />
    </div> : settingEval ? <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
      event.preventDefault();
      if (await submit({ action: "evaluation", comparison_id: id, expected })) setSettingEval(false);
    }}>
      <label className="flex flex-col gap-1 text-sm">
        {pl ? "Oczekiwana pauza w demonstracji" : "Expected demo pause"}
        <select className={patternInput} value={expected} onChange={(event) => setExpected(event.target.value as Direction)}>
          <option value="">{pl ? "Wybierz" : "Choose"}</option>
          {Object.entries(directions(pl)).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
      <button type="submit" className={choice(true)} disabled={disabled || !expected}>{pl ? "Zapisz" : "Save"}</button>
      <button type="button" className={choice()} disabled={disabled} onClick={() => setSettingEval(false)}>
        {pl ? "Anuluj" : "Cancel"}
      </button>
    </form> : result.delta_ms !== undefined ? <button type="button" className={choice()} disabled={disabled}
      onClick={() => setSettingEval(true)}>{pl ? "Zapisz ewaluację" : "Save eval"}</button> : null}
  </div>;
}

export function SavedWorkList({ pl, kind, onOpen }: {
  pl: boolean; kind: WorkKind; onOpen: (reference?: ReviewedRealTake) => void;
}) {
  const [items, setItems] = useState<SavedWork[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [offset, setOffset] = useState(0);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const search = new URLSearchParams({ activity: kind, offset: String(offset) });
    void patternRequest<WorkPage>(founderChatPath + "?" + search).then((page) => {
      if (!active) return;
      if (!Array.isArray(page.items)) throw new Error("Missing saved work list");
      setItems((previous) => offset ? [...previous, ...page.items] : page.items);
      setNext(page.next_offset);
    }).catch(() => { if (active) setFailed(true); }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [kind, offset, attempt]);

  const title = kind === "experiment" ? (pl ? "Eksperymenty z czatu" : "Chat experiments")
    : (pl ? "Ewaluacje z czatu" : "Chat evals");
  return <section className="space-y-2" aria-label={title}>
    <h2 className="m-0 font-semibold">{title}</h2>
    {!busy && !failed && !items.length ? <p className="m-0 text-sm text-muted-foreground">
      {pl ? "Porównaj nagrania na czacie, aby dodać pierwszy wpis." : "Compare recordings in Chat to save your first entry."}
    </p> : null}
    {busy ? <p role="status" className="m-0 text-sm">{pl ? "Wczytywanie…" : "Loading…"}</p> : null}
    {items.map((work) => <article key={work.id} className="space-y-2 rounded-lg border border-border p-3">
      <button type="button" className="min-h-11 text-left font-medium underline underline-offset-4" onClick={() => {
        const ref = work.reference;
        onOpen(ref ? { takeId: ref.take_id, reviewId: ref.review_id } : undefined);
      }}>{work.title}</button>
      <PauseResult pl={pl} result={work.comparison} />
      <EvalResult pl={pl} work={work} />
    </article>)}
    {failed || next !== null ? <button type="button" className={choice()} disabled={busy} onClick={() => {
      setBusy(true); setFailed(false);
      if (failed) setAttempt((number) => number + 1);
      else if (next !== null) setOffset(next);
    }}>{failed ? (pl ? "Spróbuj ponownie" : "Try again") : (pl ? "Pokaż więcej" : "Show more")}</button> : null}
  </section>;
}
