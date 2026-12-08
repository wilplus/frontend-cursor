"use client";

import { useRef, useState, type ReactNode } from "react";
import { ExamplePlayer, type Example } from "./InterventionExercise";
import { choiceBubble } from "./ui";

export type Provider = "voxtral" | "elevenlabs";
export type Guidance = "written" | "recording" | "both";
export type Clip = { attempt?: string; media?: Example; error?: string };
type Scores = [number, number, number];
export type Judgment = { status: "rated" | "skipped" | "changed_words" | "failed"; attempt?: string; scores?: Scores };
export type Revealed = { provider: Provider; guidance: Guidance; model: string; status: Judgment["status"]; scores: Scores | null; error: string | null };
type Say = (english: string, polish: string) => string;

const neutral = "rounded-xl border border-border bg-muted/20 p-3.5";
const quiet = "min-h-10 px-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:underline disabled:opacity-50";
const label = (index: number) => String.fromCharCode(65 + index);
export const providerName = (provider: Provider) => provider === "voxtral" ? "Voxtral" : "ElevenLabs";
export const guidanceName = (mode: Guidance, say: Say) => ({
  written: say("Written only", "Tylko instrukcje"),
  recording: say("Recording only", "Tylko nagranie"),
  both: say("Written and recording", "Instrukcje i nagranie"),
})[mode];

function RatingFields({ values, onChange, clip, disabled, say }: {
  values: number[]; onChange: (index: number, value: number) => void; clip: string; disabled: boolean; say: Say;
}) {
  const metrics = [
    say("Sounds like the speaker", "Brzmi jak mówca"),
    say("Matches the delivery target", "Pasuje do wskazówki"),
    say("Sounds natural", "Brzmi naturalnie"),
  ];
  return <div className="grid gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="m-0 font-semibold">{say(`Rate clip ${clip}`, `Oceń klip ${clip}`)}</h4>
      <span className="text-xs text-muted-foreground">{say("1 Low · 5 High", "1 Nisko · 5 Wysoko")}</span>
    </div>
    {metrics.map((metric, index) => <fieldset key={metric} className="m-0 min-w-0 border-0 p-0" disabled={disabled}>
      <legend className="mb-1 text-sm font-medium">{metric}</legend>
      <div className="flex flex-wrap gap-1.5">
        {[1, 2, 3, 4, 5].map((value) => <label key={value} className={`flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg border text-sm focus-within:ring-2 focus-within:ring-ring ${values[index] === value
          ? "border-primary bg-primary/10 font-semibold text-foreground" : "border-border"}`}>
          <input type="radio" name={`feedforward-${clip}-${index}`} value={value} className="sr-only"
            checked={values[index] === value} onChange={() => onChange(index, value)} />
          {value}
        </label>)}
      </div>
    </fieldset>)}
  </div>;
}

export function feedforwardIssue(code: string | null | undefined, say: Say) {
  switch (code) {
    case "COACH_WORDS_CHANGED":
      return say("Read the selected words exactly, using the delivery you want.", "Przeczytaj dokładnie zaznaczone słowa w wybrany sposób.");
    case "COACH_AUDIO_UNAVAILABLE":
      return say("Record a clear reading of up to 15 seconds.", "Nagraj wyraźną wypowiedź trwającą do 15 sekund.");
    case "COACH_LANGUAGE_UNAVAILABLE":
      return say("The recording needs recognizable English or Polish speech.", "Nagranie musi zawierać rozpoznawalną mowę po angielsku lub polsku.");
    case "COACH_VOICE_CHECK_FAILED":
      return say("The generated clip failed the wording or audio check.", "Wygenerowany klip nie przeszedł kontroli słów lub dźwięku.");
    case "SPEAKER_VOICE_UNAVAILABLE":
      return say("ElevenLabs needs an active AI voice for this speaker.", "ElevenLabs wymaga aktywnego głosu AI tego mówcy.");
    case "VOXTRAL_PASSAGE_UNAVAILABLE":
    case "MOMENT_UNAVAILABLE":
      return say("Voxtral couldn’t use these words. Try another fragment.", "Voxtral nie mógł użyć tych słów. Spróbuj innego fragmentu.");
    case "AI_VOICE_LIMIT":
      return say("The speaker’s AI voice has reached its usage limit.", "Głos AI mówcy osiągnął limit użycia.");
    default:
      return say("Audio could not be generated. Try again.", "Nie udało się wygenerować nagrania. Spróbuj ponownie.");
  }
}

function Outcome({ trial, say }: { trial: Revealed; say: Say }) {
  if (trial.status === "rated" && trial.scores) {
    const [voice, delivery, natural] = trial.scores;
    return <p className="m-0 text-sm text-muted-foreground">
      {say("Voice", "Głos")} {voice} · {say("Delivery", "Wykonanie")} {delivery} · {say("Naturalness", "Naturalność")} {natural}
    </p>;
  }
  return <p className="m-0 text-sm text-muted-foreground">
    {trial.status === "changed_words"
      ? say("Words changed", "Zmienione słowa")
      : trial.status === "skipped" ? say("Skipped", "Pominięty")
        : feedforwardIssue(trial.error, say)}
  </p>;
}

export default function FeedforwardBlindReview({ clips, direction, original, say, onReveal, onBack }: {
  clips: Clip[]; direction: string; original: ReactNode; say: Say;
  onReveal: (judgments: Judgment[]) => Promise<Revealed[]>; onBack: () => void;
}) {
  const [index, setIndex] = useState(() => Math.max(0, clips.findIndex((clip) => clip.media)));
  const [judgments, setJudgments] = useState<(Judgment | null)[]>(() => clips.map((clip) => clip.media ? null
    : { status: "failed", attempt: clip.attempt }));
  const [drafts, setDrafts] = useState<Record<number, number[]>>({});
  const [results, setResults] = useState<Revealed[]>();
  const [revealing, setRevealing] = useState(false);
  const [failure, setFailure] = useState("");
  const inFlight = useRef(false);
  const clip = clips[index];
  const scores = drafts[index] ?? judgments[index]?.scores ?? [0, 0, 0];
  const complete = judgments.every((judgment) => judgment !== null);
  const reviewed = judgments.filter(Boolean).length;
  const tag = label(index);

  function score(metric: number, value: number) {
    setDrafts((prior) => ({ ...prior, [index]: scores.map((entry, i) => i === metric ? value : entry) }));
  }

  function save(status: Judgment["status"]) {
    if (!clip.media || (status === "rated" && scores.some((value) => !value))) return;
    const next = [...judgments];
    next[index] = { attempt: clip.attempt, status, ...(status === "rated" ? { scores: scores as Scores } : {}) };
    setJudgments(next);
    setDrafts((prior) => {
      const remaining = { ...prior };
      delete remaining[index];
      return remaining;
    });
    const unreviewed = next.findIndex((judgment, position) => position > index && !judgment);
    const pending = unreviewed >= 0 ? unreviewed : next.findIndex((judgment) => !judgment);
    if (pending >= 0) setIndex(pending);
  }

  async function reveal() {
    if (!judgments.every((judgment): judgment is Judgment => judgment !== null) || inFlight.current) return;
    inFlight.current = true;
    setRevealing(true);
    setFailure("");
    try {
      setResults(await onReveal(judgments));
    } catch (error) {
      setFailure(error instanceof Error ? error.message : say("Couldn’t reveal results.", "Nie udało się ujawnić wyników."));
    } finally {
      inFlight.current = false;
      setRevealing(false);
    }
  }

  return <section aria-label={say("Blind listening", "Odsłuch w ciemno")} className="grid min-w-0 gap-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="m-0 text-xl font-semibold tracking-tight">
        {results ? say("Comparison results", "Wyniki porównania") : say("Blind listening", "Odsłuch w ciemno")}
      </h3>
      <span className="text-sm text-muted-foreground">
        {say(`${reviewed} of ${clips.length} reviewed`, `Sprawdzono ${reviewed} z ${clips.length}`)}
      </span>
    </header>
    <div className={`${neutral} grid gap-2`}>
      <p className="m-0 text-sm font-semibold">{say("Speaker reference", "Nagranie odniesienia")}</p>
      {original}
      <p className="m-0 break-words text-sm"><span className="font-semibold">{say("Delivery target", "Cel wykonania")}</span><br />{direction}</p>
    </div>
    {results ? <ol className="m-0 grid list-none gap-2 p-0">
      {results.map((trial, slot) => <li key={slot} className={`${neutral} grid gap-1.5`}>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-xs font-medium text-muted-foreground">{say(`Clip ${label(slot)}`, `Klip ${label(slot)}`)}</span>
          <p className="m-0 font-semibold">{providerName(trial.provider)} · {guidanceName(trial.guidance, say)}</p>
        </div>
        <Outcome trial={trial} say={say} />
        {clips[slot].media && <ExamplePlayer example={clips[slot].media} title={say(`Play clip ${label(slot)}`, `Odtwórz klip ${label(slot)}`)} />}
        <small className="text-xs text-muted-foreground">{trial.model}</small>
      </li>)}
    </ol> : <>
      <nav aria-label={say("Shuffled clips", "Klipy w losowej kolejności")} className="grid grid-cols-6 gap-1.5">
        {clips.map((_, slot) => <button key={slot} type="button" aria-current={index === slot || undefined}
          aria-label={say(`Clip ${label(slot)}`, `Klip ${label(slot)}`)} disabled={revealing} onClick={() => setIndex(slot)}
          className={`min-h-10 rounded-lg border px-1 text-sm font-medium ${index === slot ? "border-primary text-primary" : "border-border"}`}>
          {label(slot)}
        </button>)}
      </nav>
      {clip.media ? <>
        <div className={`${neutral} grid gap-1.5`}>
          <ExamplePlayer key={index} example={clip.media} title={say(`Play clip ${tag}`, `Odtwórz klip ${tag}`)} />
          <button type="button" className={`${quiet} justify-self-start`} disabled={revealing} onClick={() => save("changed_words")}>
            {say("Flag changed words", "Zgłoś zmienione słowa")}
          </button>
        </div>
        <RatingFields values={scores} onChange={score} clip={tag} say={say} disabled={revealing} />
      </> : <p className={`${neutral} m-0 text-sm`}>{say("Audio unavailable for this clip.", "Nagranie dla tego klipu jest niedostępne.")}</p>}
    </>}
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
      <button type="button" className={quiet} disabled={revealing} onClick={onBack}>
        {say("Back to demonstration", "Wróć do demonstracji")}
      </button>
      {!results && <div className="flex flex-wrap items-center gap-2">
        {clip.media && <button type="button" className={quiet} disabled={revealing} onClick={() => save("skipped")}>{say("Skip clip", "Pomiń klip")}</button>}
        {clip.media && (!complete || drafts[index]) && <button type="button" className={choiceBubble(true)}
          disabled={revealing || scores.some((value) => !value)} onClick={() => save("rated")}>
          {say("Save and next", "Zapisz i przejdź dalej")}
        </button>}
        {complete && !drafts[index] && <button type="button" className={choiceBubble(true)} disabled={revealing} onClick={() => void reveal()}>
          {revealing ? say("Revealing…", "Ujawniam…") : say("Reveal results", "Ujawnij wyniki")}
        </button>}
      </div>}
    </div>
    {failure && <p role="alert" className="m-0 text-sm">{failure}</p>}
  </section>;
}
