"use client";

import { useEffect, useState } from "react";
import { useRecorder } from "./ShapeFix";
import VoiceFeedbackPreview, { type FeedbackTargets, type VoiceTool } from "./VoiceFeedbackPreview";
import { patternInput, patternRequest } from "./speakingPatterns";
import { choiceBubble } from "./ui";

const TOOLS = {
  rehearse: { names: ["Say the line", "Powtórz zdanie"], directions: { say_it: ["Rehearse", "Przećwicz"] } },
  sniper: { names: ["Pace · Sniper", "Tempo · Sniper"], directions: { slower: ["More room", "Więcej czasu"], quicker: ["More connected", "Płynniej"] } },
  pause: { names: ["Pauses", "Pauzy"], directions: { add: ["Add a pause", "Dodaj pauzę"], shorten: ["Shorten a pause", "Skróć pauzę"] } },
  loudness: { names: ["Relative loudness", "Względna głośność"], directions: { hold_ending: ["Keep the ending audible", "Utrzymaj głośność zakończenia"] } },
  pitch: { names: ["Pitch variation", "Zmiana wysokości głosu"], directions: { more_variation: ["More contrast", "Więcej kontrastu"], less_variation: ["Less contrast", "Mniej kontrastu"] } },
  none: { names: ["No exercise", "Bez ćwiczenia"], directions: { none: ["None", "Brak"] } },
} as const;

export type Exercise = {
  tool: keyof typeof TOOLS; direction: string; line: string; instruction: string; goal: string; pause_after: number | null;
};
export type Example = {
  audio: string; content_type: string; receipt?: string;
  source?: "voxtral_fragment" | "coach_recording" | "elevenlabs_coach"; source_claim_id?: string;
  coach_demo?: Example; delivery_direction?: string; local_preview?: true;
};
export type Intervention = {
  exercise: Exercise; decision: "approve" | "reject"; reason: string; has_example?: boolean;
};
export const NO_EXERCISE: Exercise = { tool: "none", direction: "none", line: "", instruction: "", goal: "", pause_after: null };

export const sameExerciseTarget = (left: Exercise, right: Exercise) =>
  left.tool === right.tool && left.direction === right.direction && left.pause_after === right.pause_after;

export const audioKey = (plan: Exercise) =>
  JSON.stringify([plan.tool, plan.direction, plan.line.trim(), plan.pause_after]);

const voiceTool = (tool: Exercise["tool"]): tool is VoiceTool => tool !== "none" && tool !== "rehearse";
const button = (primary = false) => `${choiceBubble(primary)} self-start`;

function ExampleActions({ original, corrected, guided, valid, locked, saved, mic, disabled, say, load }: {
  original: boolean; corrected: boolean; guided: boolean; valid: boolean; locked: boolean; saved: boolean;
  mic: ReturnType<typeof useRecorder>; disabled: boolean; say: (en: string, pl: string) => string;
  load: (recording?: Blob, read?: boolean, render?: "original" | "corrected") => Promise<void>;
}) {
  return <div className="flex flex-wrap gap-2">
    {original ? <button className={button()} type="button" disabled={locked}
      onClick={() => void load(undefined, false, "original")}>{say("Hear an AI example", "Posłuchaj przykładu AI")}</button> : null}
    {guided ? <button className={button()} type="button" disabled={locked || !valid}
      onClick={() => void load(undefined, false, corrected ? "corrected" : undefined)}>
      {say("Generate audio preview", "Wygeneruj podgląd audio")}</button> : null}
    {saved ? <button className={button()} type="button" disabled={locked}
      onClick={() => void load(undefined, true)}>{say("Load saved example", "Wczytaj zapisany przykład")}</button> : null}
    <button className={button()} type="button" disabled={disabled || mic.requesting || !valid}
      onClick={() => {
        if (mic.recording) { mic.stop(); return; }
        void mic.start();
      }}>
      {mic.recording ? `${say("Finish recording", "Zakończ nagranie")} · ${Math.floor(mic.elapsedMs / 1000)} s`
        : say("Record a coach example", "Nagraj przykład trenera")}
    </button>
  </div>;
}

export function canUseVoxtral(exercise: Exercise) {
  return exercise.tool === "rehearse" || exercise.tool === "sniper" ||
    (exercise.tool === "pause" && exercise.direction === "add");
}

export function ExamplePlayer({ example, title }: { example: Example; title: string }) {
  return <audio aria-label={title} className="w-full" controls preload="metadata"
    src={`data:${example.content_type};base64,${example.audio}`} />;
}

export async function encodeRecording(blob: Blob): Promise<Example> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let raw = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    raw += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return { audio: btoa(raw), content_type: blob.type.split(";")[0] };
}

export default function InterventionExercise({ locale, path, reviewId, words, exercise, onChange,
  onPreview, existingVersion, targets, disabled, onBusy, voxtral = false, forceNoExercise = false, fieldsOnly = false }: {
  locale: string; path: string; reviewId: string; words: string[]; exercise: Exercise;
  onChange: (exercise: Exercise) => void; onPreview: (example: Example | null) => void;
  existingVersion?: number; targets?: FeedbackTargets; disabled: boolean; onBusy: (busy: boolean) => void;
  voxtral?: boolean; forceNoExercise?: boolean; fieldsOnly?: boolean;
}) {
  const [example, setExample] = useState<{ key: string; media: Example }>();
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState(false);
  const language = locale === "pl" ? 1 : 0;
  const say = (en: string, pl: string) => language ? pl : en;
  const key = audioKey(exercise);
  const wordsRequired = exercise.tool !== "none";
  const guidedLine = exercise.line.trim() === words.join(" ");
  const canLoad = voiceTool(exercise.tool) && guidedLine;
  const canRenderVoxtral = voxtral && canUseVoxtral(exercise);
  const title = say("Feedforward example", "Przykład do powtórzenia");
  const change = (patch: Partial<Exercise>) => {
    const next = { ...exercise, ...patch };
    if (!sameExerciseTarget(next, exercise) || next.line !== exercise.line) {
      next.instruction = "";
      next.goal = "";
    }
    if (audioKey(next) !== key) { onPreview(null); setExample(undefined); setFailure(false); }
    onChange(next);
  };
  async function load(recording?: Blob, read?: boolean, render?: "original" | "corrected") {
    setLoading(true); onBusy(true); setFailure(false);
    try {
      const media = await patternRequest<Example>(path, "POST", read
        ? { action: "read_example", review_id: reviewId, version: existingVersion }
        : { action: "preview_example", review_id: reviewId, exercise,
          ...(render ? { voxtral: render } : {}),
          ...(recording ? { example: await encodeRecording(recording) } : {}) }, 90_000);
      setExample({ key, media });
      if (!read && render !== "original") onPreview(media);
    } catch { setFailure(true); }
    finally { setLoading(false); onBusy(false); }
  }
  const mic = useRecorder(15, (blob) => void load(blob));
  useEffect(() => {
    if (!fieldsOnly) onBusy(loading || mic.requesting || mic.recording);
  }, [loading, mic.requesting, mic.recording, onBusy, fieldsOnly]);
  const locked = disabled || loading || mic.requesting || mic.recording;
  const valid = exercise.line.trim() && exercise.instruction.trim() && exercise.goal.trim()
    && (exercise.tool !== "pause" || exercise.pause_after !== null);
  return <section className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:p-4">
    <h3 className="m-0 font-semibold">{say("Practice exercise", "Ćwiczenie")}</h3>
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="flex flex-col gap-1">{say("Exercise", "Rodzaj ćwiczenia")}
        <select className={patternInput} value={exercise.tool} disabled={locked || forceNoExercise}
          onChange={(event) => {
            const tool = event.target.value as Exercise["tool"];
            change({ tool, direction: Object.keys(TOOLS[tool].directions)[0],
              pause_after: null, ...(fieldsOnly && !exercise.line ? { line: words.join(" ") } : {}) });
          }}>
          {(Object.keys(TOOLS) as Exercise["tool"][]).map((tool) => <option key={tool} value={tool}
            disabled={tool === "pause" && words.length < 2}>{TOOLS[tool].names[language]}</option>)}
        </select>
      </label>
      {wordsRequired ? <label className="flex flex-col gap-1">{say("Target", "Cel głosowy")}
        <select className={patternInput} value={exercise.direction} disabled={locked}
          onChange={(event) => change({ direction: event.target.value })}>
          {Object.entries(TOOLS[exercise.tool].directions).map(([id, names]) =>
            <option key={id} value={id}>{names[language]}</option>)}
        </select>
      </label> : null}
    </div>
    {wordsRequired ? <>
      {exercise.tool === "pause" ? <label className="flex flex-col gap-1">{say("Pause after", "Pauza po słowie")}
        <select className={patternInput} value={exercise.pause_after ?? ""} disabled={locked}
          onChange={(event) => change({ pause_after: Number(event.target.value) })}>
          <option value="" disabled>{say("Choose a word", "Wybierz słowo")}</option>
          {words.slice(0, -1).map((word, index) => <option key={index} value={index + 1}>{index + 1}. {word}</option>)}
        </select>
      </label> : null}
      {([
        ["line", say("Words to practice", "Słowa do przećwiczenia"), 1200],
        ["instruction", say("Retry instruction", "Wskazówka do powtórki"), 1000],
        ["goal", say("What should improve?", "Co ma się poprawić?"), 1000],
      ] as const).map(([field, label, limit]) => <label key={field} className="flex flex-col gap-1">
        {label}
        <textarea className={patternInput} value={exercise[field]} maxLength={limit} disabled={locked}
          onChange={(event) => change({ [field]: event.target.value })} />
      </label>)}
      {!fieldsOnly && <><ExampleActions original={voxtral} corrected={canRenderVoxtral} guided={canLoad || canRenderVoxtral}
        valid={Boolean(valid)} locked={locked} saved={Boolean(existingVersion && !example)}
        mic={mic} disabled={disabled || loading} say={say} load={load} />
      {mic.denied ? <p role="status" className="m-0 text-sm">{say("The microphone is unavailable.", "Mikrofon jest niedostępny.")}</p> : null}
      {loading ? <p role="status" className="m-0 text-sm">{say("Preparing the example…", "Przygotowuję przykład…")}</p> : null}
      {failure ? <p role="alert" className="m-0 text-sm">
        {say("The example couldn’t be prepared. Try again or record a coach example.", "Nie udało się przygotować przykładu. Spróbuj ponownie lub nagraj własny.")}
      </p> : null}
      {example?.key === key ? <ExamplePlayer example={example.media} title={title} /> : null}
      </>}
      {voiceTool(exercise.tool) ? <VoiceFeedbackPreview key={JSON.stringify([key, targets])}
        polish={language === 1} tool={exercise.tool} direction={exercise.direction} targets={targets} disabled={locked} /> : null}
    </> : null}
  </section>;
}
