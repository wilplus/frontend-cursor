"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import MediaPlayer from "@/components/results/MediaPlayer";
import InterventionExercise, { audioKey, type Example, type Exercise, type Intervention } from "./InterventionExercise";
import type { FeedbackTargets } from "./VoiceFeedbackPreview";
import { MIC_FEEDBACK_VERSION } from "./voiceFeedbackFeatures";
import { Bubble, choiceBubble } from "./ui";
import { patternInput, patternRequest, speakingPatternPath, type PatternKind } from "./speakingPatterns";

const PATH = `${speakingPatternPath}/real-takes`;
const COPY = {
  real: ["Real Takes", "Prawdziwe ujęcia"],
  take: ["Take", "Ujęcie"],
  reviewed: ["Reviewed", "Ocenione"],
  toReview: ["To review", "Do oceny"],
  takesReviewed: ["Takes reviewed", "Ocenione ujęcia"],
  takesToReview: ["Takes to review", "Ujęcia do oceny"],
  countsUnit: ["A Take counts as reviewed after your first saved judgment other than Unsure.",
    "Ujęcie liczy się jako ocenione po zapisaniu pierwszej rozstrzygającej oceny."],
  firstTraining: ["First Picker training", "Pierwszy trening Pickera"],
  fragments: ["reviewed fragments", "ocenionych fragmentów"],
  testSet: ["Collection target. Training also needs a separate test set.",
    "Cel zbierania danych. Trening wymaga też osobnego zestawu testowego."],
  loadingCounts: ["Loading review counts…", "Wczytywanie liczby ocen…"],
  failedCounts: ["Couldn’t load review counts.", "Nie udało się wczytać liczby ocen."],
  more: ["Show more", "Pokaż więcej"],
  loading: ["Loading Takes…", "Wczytywanie ujęć…"],
  failed: ["Couldn’t open or save this review. Try again.", "Nie udało się otworzyć lub zapisać oceny. Spróbuj ponownie."],
  empty: ["No Takes on this page.", "Brak ujęć na tej stronie."],
  retry: ["Try again", "Spróbuj ponownie"],
  back: ["Back", "Wstecz"],
  whole: ["Play the whole Take", "Odtwórz całe ujęcie"],
  clip: ["Play the selected words", "Odtwórz zaznaczony fragment"],
  select: ["Choose a fragment", "Wybierz fragment"],
  candidates: ["Proposed fragments", "Zaproponowane fragmenty"],
  first: ["First word", "Pierwsze słowo"],
  last: ["Last word", "Ostatnie słowo"],
  description: ["What did you hear?", "Co słyszysz?"],
  judgement: ["Your judgment", "Twoja ocena"],
  error: ["Needs feedback", "Wymaga informacji zwrotnej"],
  praise: ["Strength", "Mocna strona"],
  control: ["Nothing needed", "Bez zmian"],
  unsure: ["Unsure", "Nie mam pewności"],
  save: ["Save observation", "Zapisz obserwację"],
  observation: ["Your observation", "Twoja obserwacja"],
  previous: ["Saved reviews", "Zapisane oceny"],
  before: ["Before", "Przed"],
  after: ["After", "Po"],
  proposal: ["Original Picker suggestion", "Oryginalna sugestia Pickera"],
  use: ["Use this wording", "Użyj tego sformułowania"],
  rewrite: ["Wording", "Sformułowanie"],
  delivery: ["Delivery guidance", "Wskazówka dotycząca sposobu mówienia"],
  appraisal: ["Reappraisal", "Zmiana spojrzenia"],
  better: ["Human better Take", "Lepsze ujęcie mówcy"],
  choose: ["Choose a later Take", "Wybierz późniejsze ujęcie"],
  accept: ["Accept in Library", "Przyjmij do biblioteki"],
  saved: ["Accepted in Library", "Przyjęte do biblioteki"],
  version: ["Version", "Wersja"],
  reason: ["Review note", "Notatka trenera"],
  reject: ["Reject proposal", "Odrzuć propozycję"],
  rejected: ["Rejected", "Odrzucone"],
  history: ["Review history", "Historia ocen"],
  originalExercise: ["Proposed exercise", "Zaproponowane ćwiczenie"],
} as const;

type Locale = string;
type Room = "waiting" | "library";
type Take = { id: string; created_at: string; take_index: number | null };
type Window = { start_ms: number; end_ms: number };
type Word = Window & { text: string };
type Nomination = Window & { id: string };
type Playback = { url: string; duration_ms: number };
type Coaching = { rewrite: string; delivery: string; appraisal: string };
const INTERVENTION_PAIR = "delivery-demo-or-split-v1";
const preferenceOptions = {
  delivery_demo: ["A · Keep the words and demonstrate the delivery.", "A · Zachowaj słowa i pokaż, jak je wypowiedzieć."],
  split_sentence: ["B · Split the sentence into two and try again.", "B · Podziel zdanie na dwa i spróbuj ponownie."],
  either: ["Either", "Obie opcje są równie dobre"],
  neither: ["Neither", "Żadna z nich"],
} as const;
type PreferenceChoice = keyof typeof preferenceOptions;
type Review = Window & {
  id: string;
  intervention_pair?: string;
  voxtral_example?: boolean;
  observation: { description: string; kind: PatternKind; words: string };
  nomination: (Nomination & { relation: string; rewrite: string | null; words: string;
    suggestion: { pattern: string } }) | null;
  proposal?: Coaching & { exercise: Exercise; version: string };
  versions: { version: number; approved: Coaching & { intervention?: Intervention; intervention_preference?: { pair: string; choice: PreferenceChoice } }; better_take_id: string | null }[];
  better_take?: Playback | null;
};
type Detail = {
  take: Take; words: Word[]; playback: Playback; nominations: Nomination[];
  reviews: Review[]; better_takes: Take[];
  matched_feedback?: { version: string; targets: FeedbackTargets };
};
type Item = { take: Take; review_id?: string; words?: string; kind?: PatternKind; reviewed?: boolean };
type Page = { items: Item[]; next_offset: number | null };
type Progress = { takes_reviewed: number; takes_to_review: number; reviewed_fragments: number; first_picker_target: number };
export type OpenRealTake = { takeId: string; reviewId?: string };
export type ReviewedRealTake = Required<OpenRealTake>;
type ReviewActions = {
  onChat?: (reference: ReviewedRealTake) => void;
  onApproved?: (reference: ReviewedRealTake) => void;
};

const say = (locale: Locale, key: keyof typeof COPY) => COPY[key][locale === "pl" ? 1 : 0];
const action = (primary = false) => `${choiceBubble(primary)} self-start`;
const coachingFields = ["rewrite", "delivery", "appraisal"] as const;

function caption(locale: Locale, take: Take) {
  return `${say(locale, "take")}${take.take_index === null ? "" : ` ${take.take_index}`} · ${new Date(take.created_at).toLocaleString(locale, {
    dateStyle: "medium", timeStyle: "short",
  })}`;
}

function ReviewCounts({ locale }: { locale: Locale }) {
  const [progress, setProgress] = useState<Progress | null>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void patternRequest<Progress>(`${PATH}?view=progress`, "GET", undefined, 15_000)
      .then((counts) => {
        if (typeof counts.takes_reviewed !== "number" || typeof counts.takes_to_review !== "number"
            || typeof counts.reviewed_fragments !== "number" || !(counts.first_picker_target > 0)) {
          throw new Error("Missing progress");
        }
        if (active) setProgress(counts);
      })
      .catch(() => { if (active) setProgress(null); });
    return () => { active = false; };
  }, [attempt]);
  if (progress === undefined) return <p role="status" className="m-0 text-sm text-muted-foreground">{say(locale, "loadingCounts")}</p>;
  if (progress === null) return <div className="flex items-center gap-2 text-sm text-muted-foreground">
    <span role="status">{say(locale, "failedCounts")}</span>
    <button className="min-h-11 underline underline-offset-4" type="button" onClick={() => {
      setProgress(undefined); setAttempt((n) => n + 1);
    }}>{say(locale, "retry")}</button>
  </div>;
  const format = new Intl.NumberFormat(locale);
  return <section className="rounded-lg border border-border p-3 sm:p-4" aria-label={say(locale, "firstTraining")}>
    <dl className="m-0 grid grid-cols-2 gap-3">
      <div>
        <dt className="text-sm text-muted-foreground">{say(locale, "takesReviewed")}</dt>
        <dd className="m-0 text-xl font-semibold tabular-nums">{format.format(progress.takes_reviewed)}</dd>
      </div>
      <div>
        <dt className="text-sm text-muted-foreground">{say(locale, "takesToReview")}</dt>
        <dd className="m-0 text-xl font-semibold tabular-nums">{format.format(progress.takes_to_review)}</dd>
      </div>
    </dl>
    <p className="mt-2 text-xs text-muted-foreground">{say(locale, "countsUnit")}</p>
    <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-3 text-sm">
      <h3 className="m-0 font-semibold">{say(locale, "firstTraining")}</h3>
      <span className="tabular-nums text-muted-foreground">
        {format.format(progress.reviewed_fragments)} / {format.format(progress.first_picker_target)} {say(locale, "fragments")}
      </span>
    </div>
    <progress className="mt-2 h-2 w-full accent-primary" aria-label={say(locale, "firstTraining")}
      value={Math.min(progress.reviewed_fragments, progress.first_picker_target)} max={progress.first_picker_target} />
    <p className="mb-0 mt-1 text-xs text-muted-foreground">{say(locale, "testSet")}</p>
  </section>;
}

export function RealTakeQueue({ locale, navigation, initialReference, onChat, onApproved }: ReviewActions & {
  locale: Locale; navigation: ReactNode; initialReference?: OpenRealTake;
}) {
  const [reference, setReference] = useState<OpenRealTake | null>(initialReference ?? null);
  if (reference) return <RealTakeReview locale={locale} reference={reference} onBack={() => setReference(null)}
    onChat={onChat} onApproved={onApproved} />;
  return <>
    {navigation}
    <ReviewCounts locale={locale} />
    <RealTakeList locale={locale} room="waiting" onOpen={setReference} />
  </>;
}

export function RealTakeList({ locale, room, onOpen }: {
  locale: Locale; room: Room; onOpen: (ref: OpenRealTake) => void;
}) {
  const [page, setPage] = useState<Page | null>(null);
  const [busy, setBusy] = useState(true);
  const [failure, setFailure] = useState(false);
  const active = useRef(true);
  const load = async (offset: number) => {
    setBusy(true); setFailure(false);
    try {
      const got = await patternRequest<Page>(`${PATH}?room=${room}&offset=${offset}`);
      if (!Array.isArray(got.items)) throw new Error("Missing Takes");
      if (active.current) setPage((old) => ({
        ...got, items: offset ? [...(old?.items ?? []), ...got.items] : got.items,
      }));
    } catch { if (active.current) setFailure(true); }
    finally { if (active.current) setBusy(false); }
  };
  useEffect(() => {
    active.current = true;
    void load(0);
    return () => { active.current = false; };
    // Parent keys the list by room and remounts it on returning from a review.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <section className="flex flex-col gap-2" aria-label={say(locale, "real")}>
    <h2 className="m-0 text-base font-semibold">{say(locale, "real")}</h2>
    {page?.items.map(({ take, review_id, words, reviewed }) => <button key={review_id ?? take.id}
      type="button" className="rounded-lg border border-border px-3 py-2 text-left hover:bg-muted"
      onClick={() => onOpen({ takeId: take.id, reviewId: review_id })}>
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span>{caption(locale, take)}</span>
        {reviewed !== undefined ? <span className="text-muted-foreground">{say(locale, reviewed ? "reviewed" : "toReview")}</span> : null}
      </span>
      {words ? <span className="block break-words text-sm text-muted-foreground">{words}</span> : null}
    </button>)}
    {busy ? <p role="status" className="m-0 text-sm text-muted-foreground">{say(locale, "loading")}</p> : null}
    {failure ? <Bubble role="alert">{say(locale, "failed")}</Bubble> : null}
    {failure || (page?.next_offset != null && !busy) ? <button type="button" disabled={busy}
      className={action()} onClick={() => void load(page?.next_offset ?? 0)}>
      {say(locale, failure ? "retry" : "more")}
    </button> : null}
    {!busy && !failure && page && !page.items.length ? <p className="m-0 text-sm text-muted-foreground">
      {say(locale, "empty")}
    </p> : null}
  </section>;
}

export function RealTakeReview({ locale, reference, onBack, onChat, onApproved }: ReviewActions & {
  locale: Locale; reference: OpenRealTake; onBack: () => void;
}) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [open, setOpen] = useState(reference.reviewId ?? "");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const command = useRef<{ payload: string; id: string } | null>(null);
  const path = `${PATH}/${encodeURIComponent(reference.takeId)}`;
  const load = () => patternRequest<Detail>(path);
  useEffect(() => {
    let active = true;
    void load().then((result) => { if (active) setDetail(result); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  async function save(values: Record<string, unknown>) {
    if (busy) return;
    const payload = JSON.stringify(values);
    if (command.current?.payload !== payload) command.current = { payload, id: crypto.randomUUID() };
    setBusy(true); setError(false);
    try {
      const response = await patternRequest<{ review_id: string; version: number }>(path, "POST", {
        ...values, command_id: command.current.id,
      });
      const fresh = await load();
      setDetail(fresh); setOpen(response.review_id); command.current = null;
      const saved = fresh.reviews.find((item) => item.id === response.review_id)?.versions.at(-1);
      if (values.action === "approve" && saved?.version === response.version && saved.approved.intervention?.decision !== "reject") {
        onApproved?.({ takeId: reference.takeId, reviewId: response.review_id });
      }
    } catch {
      setError(true);
    } finally { setBusy(false); }
  }
  const review = detail?.reviews.find((r) => r.id === open);
  const targets = detail?.matched_feedback?.version === MIC_FEEDBACK_VERSION ? detail.matched_feedback.targets : undefined;
  const [previewing, setPreviewing] = useState(false);
  const refreshAudio = () => {
    void load().then(setDetail).catch(() => { setDetail(null); setError(true); });
  };
  return <div className="flex flex-col gap-3">
    <button type="button" className={action()} disabled={busy || previewing} onClick={onBack}>{say(locale, "back")}</button>
    {!detail && !error ? <p role="status">{say(locale, "loading")}</p> : null}
    {detail ? <>
      <h2 className="m-0 text-lg font-semibold">{caption(locale, detail.take)}</h2>
      {detail.reviews.length ? <label className="flex flex-col gap-1">
        {say(locale, "previous")}
        <select className={patternInput} value={open} disabled={busy || previewing} onChange={(e) => setOpen(e.target.value)}>
          <option value="">{say(locale, "select")}</option>
          {detail.reviews.map((r) => <option key={r.id} value={r.id}>{r.observation.words}</option>)}
        </select>
      </label> : null}
      {review && onChat ? <button type="button" className={action()} disabled={busy || previewing}
        onClick={() => onChat({ takeId: reference.takeId, reviewId: review.id })}>Chat</button> : null}
      {review ? <ApprovedReview key={`${review.id}/${review.versions.length}`} locale={locale}
        path={path} words={detail.words.filter((word) => word.end_ms > review.start_ms && word.start_ms < review.end_ms)}
        playback={detail.playback} review={review} later={detail.better_takes} busy={busy}
        targets={targets} previewing={previewing} onBusy={setPreviewing} onSave={save} onAudioError={refreshAudio} />
        : <BlindReview locale={locale} detail={detail} busy={busy} onSave={save} onAudioError={refreshAudio} />}
    </> : null}
    {error ? <Bubble role="alert">{say(locale, "failed")}</Bubble> : null}
    {!detail && error ? <button type="button" className={action()} onClick={() => {
      setError(false);
      void load().then(setDetail).catch(() => setError(true));
    }}>{say(locale, "retry")}</button> : null}
  </div>;
}

function accuracyLabel(ms: number) {
  const seconds = ms / 1000;
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, "0")}`;
}

function SelectedClip({ playback, window, label, onError }: {
  playback: Playback; window: Window; label: string; onError: () => void;
}) {
  return <MediaPlayer key={`${window.start_ms}/${window.end_ms}`} src={playback.url} compact label={label}
    startOffsetMs={window.start_ms} durationMs={window.end_ms - window.start_ms} onError={onError} />;
}

function BlindReview({ locale, detail, busy, onSave, onAudioError }: {
  locale: Locale; detail: Detail; busy: boolean;
  onSave: (values: Record<string, unknown>) => Promise<void>; onAudioError: () => void;
}) {
  const [nominationId, setNominationId] = useState("");
  const nomination = detail.nominations.find((n) => n.id === nominationId);
  const [first, setFirst] = useState(0);
  const [last, setLast] = useState(0);
  const [adjusted, setAdjusted] = useState(false);
  const [kind, setKind] = useState<PatternKind>("error");
  const [description, setDescription] = useState("");
  const words = nomination
    ? detail.words.filter((w) => w.end_ms > nomination.start_ms && w.start_ms < nomination.end_ms)
    : detail.words;
  const start = nomination && !adjusted ? nomination.start_ms : Math.max(words[first].start_ms, nomination?.start_ms ?? 0);
  const end = nomination && !adjusted ? nomination.end_ms : Math.min(words[last].end_ms, nomination?.end_ms ?? Infinity);
  const selected = detail.words.filter((w) => w.end_ms > start && w.start_ms < end);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onSave({ action: "observe", start_ms: start, end_ms: end, nomination_id: nominationId || null,
      kind, description });
  };
  return <form className="flex flex-col gap-3" onSubmit={submit}>
    <details>
      <summary className="cursor-pointer text-sm">{say(locale, "whole")}</summary>
      <MediaPlayer src={detail.playback.url} label={say(locale, "whole")} onError={onAudioError} compact />
    </details>
    {detail.nominations.length ? <label className="flex flex-col gap-1">
      {say(locale, "candidates")}
      <select className={patternInput} value={nominationId} disabled={busy} onChange={(event) => {
        const candidate = detail.nominations.find((n) => n.id === event.target.value);
        const length = candidate ? detail.words.filter((w) => w.end_ms > candidate.start_ms && w.start_ms < candidate.end_ms).length : 1;
        setNominationId(event.target.value); setAdjusted(false); setFirst(0); setLast(length - 1);
      }}>
        <option value="">{say(locale, "select")}</option>
        {[...detail.nominations].sort((a, b) => a.start_ms - b.start_ms).map((n) => <option key={n.id} value={n.id}>
          {accuracyLabel(n.start_ms)}–{accuracyLabel(n.end_ms)}
        </option>)}
      </select>
    </label> : null}
    <div className="grid gap-2 sm:grid-cols-2">
      {(["first", "last"] as const).map((field) => <label key={field} className="flex min-w-0 flex-col gap-1">
        {say(locale, field)}
        <select className={patternInput} disabled={busy} value={field === "first" ? first : last}
          onChange={(event) => {
            const index = Number(event.target.value);
            setAdjusted(true);
            if (field === "first") { setFirst(index); setLast(Math.max(index, last)); }
            else { setLast(index); setFirst(Math.min(index, first)); }
          }}>
          {words.map((word, index) => <option key={index} value={index}>
            {accuracyLabel(word.start_ms)} {word.text}
          </option>)}
        </select>
      </label>)}
    </div>
    <p className="m-0 break-words">{selected.map((w) => w.text).join(" ")}</p>
    <SelectedClip playback={detail.playback} window={{ start_ms: start, end_ms: end }}
      onError={onAudioError} label={say(locale, "clip")} />
    <label className="flex flex-col gap-1">{say(locale, "judgement")}
      <select className={patternInput} value={kind} disabled={busy} onChange={(e) => setKind(e.target.value as PatternKind)}>
        {(["error", "praise", "control", "unsure"] as const).map((name) =>
          <option key={name} value={name}>{say(locale, name)}</option>)}
      </select>
    </label>
    <label className="flex flex-col gap-1">{say(locale, "description")}
      <textarea className={patternInput} disabled={busy} value={description} maxLength={2000}
        onChange={(e) => setDescription(e.target.value)} />
    </label>
    <button className={action(true)} disabled={busy || !description.trim()} type="submit">{say(locale, "save")}</button>
  </form>;
}

function OriginalProposal({ locale, review, disabled, applyWording }: {
  locale: Locale; review: Review; disabled: boolean; applyWording: (rewrite: string) => void;
}) {
  const nomination = review.nomination;
  if (!nomination && !review.proposal) return null;
  return <details>
      <summary className="cursor-pointer text-sm">{say(locale, "proposal")}</summary>
      <div className="mt-2 flex flex-col gap-2">
        {nomination ? <Bubble>{[nomination.words, nomination.suggestion.pattern, nomination.rewrite].filter(Boolean).join("\n")}</Bubble> : null}
        {review.proposal ? <dl className="m-0 space-y-2 rounded-lg bg-muted/40 p-3 text-sm">
          {coachingFields.filter((field) => review.proposal?.[field]).map((field) => <div key={field}>
            <dt className="font-medium">{say(locale, field)}</dt><dd className="m-0">{review.proposal?.[field]}</dd>
          </div>)}
          <div><dt className="font-medium">{say(locale, "originalExercise")}</dt>
            <dd className="m-0">{[review.proposal.exercise.line, review.proposal.exercise.instruction, review.proposal.exercise.goal]
              .filter(Boolean).join(" ")}</dd></div>
        </dl> : null}
        {nomination?.rewrite && nomination.relation === "exact" ? <button type="button" className={action()} disabled={disabled}
          onClick={() => applyWording(nomination.rewrite ?? "")}>{say(locale, "use")}</button> : null}
      </div>
    </details>;
}

function ReviewHistory({ locale, versions }: { locale: Locale; versions: Review["versions"] }) {
  if (versions.length <= 1) return null;
  return <details>
      <summary className="cursor-pointer text-sm">{say(locale, "history")}</summary>
      <ol className="mt-2 space-y-2 pl-6 text-sm">
        {versions.map(({ version, approved }) => <li key={version}>
          <div>{say(locale, "version")} {version} · {say(locale, approved.intervention?.decision === "reject" ? "rejected" : "saved")}</div>
          <div>{[approved.rewrite, approved.delivery, approved.appraisal, approved.intervention?.exercise.line, approved.intervention?.exercise.instruction,
            approved.intervention?.exercise.goal, approved.intervention?.reason].filter(Boolean).join(" · ")}</div>
        </li>)}
      </ol>
    </details>;
}

function isChanged(after: Coaching, current: { exercise?: Exercise; reason: string; betterId: string; example: Example | null },
  latest: Review["versions"][number] | undefined) {
  const previous = latest?.approved.intervention;
  return !latest || Boolean(current.example) || current.betterId !== (latest.better_take_id ?? "")
    || coachingFields.some((key) => after[key].trim() !== latest.approved[key])
    || (current.exercise && JSON.stringify(current.exercise) !== JSON.stringify(previous?.exercise))
    || current.reason.trim() !== (previous?.reason ?? "");
}

function hasCoaching(review: Review, after: Coaching, exercise?: Exercise) {
  return review.observation.kind !== "error" || Boolean(exercise && exercise.tool !== "none")
    || Object.values(after).some((value) => value.trim());
}

function isValidExercise(exercise?: Exercise) {
  return !exercise || exercise.tool === "none"
    || Boolean(exercise.line.trim() && exercise.instruction.trim() && exercise.goal.trim());
}

function ApprovedReview({ locale, path, words, review, playback, later, targets, busy, previewing, onBusy, onSave, onAudioError }: {
  locale: Locale; path: string; words: Word[]; review: Review; playback: Playback; later: Take[]; busy: boolean;
  targets?: FeedbackTargets; previewing: boolean; onBusy: (busy: boolean) => void;
  onSave: (values: Record<string, unknown>) => Promise<void>; onAudioError: () => void;
}) {
  const latest = review.versions.at(-1);
  const previous = latest?.approved.intervention;
  const showPair = review.intervention_pair === INTERVENTION_PAIR;
  const savedPreference = latest?.approved.intervention_preference;
  const initialChoice = savedPreference?.pair === INTERVENTION_PAIR ? savedPreference.choice : null;
  const [choice, setChoice] = useState<PreferenceChoice | null>(initialChoice);
  const [after, setAfter] = useState<Coaching>(() => {
    const source = latest?.approved ?? review.proposal;
    return { rewrite: source?.rewrite ?? "", delivery: source?.delivery ?? "", appraisal: source?.appraisal ?? "" };
  });
  const [exercise, setExercise] = useState(previous?.exercise ?? review.proposal?.exercise);
  const [example, setExample] = useState<Example | null>(null);
  const [reason, setReason] = useState(previous?.reason ?? "");
  const [betterId, setBetterId] = useState(latest?.better_take_id ?? "");
  const disabled = busy || previewing;
  const valid = isValidExercise(exercise);
  const changed = choice !== initialChoice || isChanged(after, { exercise, reason, betterId, example }, latest);
  const canApprove = !disabled && valid
    && hasCoaching(review, after, exercise) && (changed || previous?.decision === "reject");
  const canReject = !disabled && valid && Boolean(reason.trim()) && (changed || previous?.decision !== "reject");
  const existingVersion = previous?.has_example && exercise && audioKey(previous.exercise) === audioKey(exercise)
    ? latest?.version : undefined;
  function submit(decision: Intervention["decision"]) {
    void onSave({ action: "approve", review_id: review.id, version: (latest?.version ?? 0) + 1,
      ...(showPair && choice ? { intervention_preference: { pair: INTERVENTION_PAIR, choice } } : {}),
      ...after, better_take_id: decision === "approve" ? betterId || null : null,
      ...(exercise ? { intervention: { exercise, decision, reason, ...(decision === "approve" && example ? { example } : {}) } } : {}) });
  }
  return <form className="flex flex-col gap-3" onSubmit={(event) => {
    event.preventDefault();
    if (canApprove) submit("approve");
  }}>
    <h3 className="m-0 font-semibold">{say(locale, "before")}</h3>
    <SelectedClip playback={playback} window={review} onError={onAudioError} label={say(locale, "clip")} />
    <p className="m-0 break-words">{review.observation.words}</p>
    <Bubble>{say(locale, "observation")} · {say(locale, review.observation.kind)}{"\n"}{review.observation.description}</Bubble>
    {showPair ? <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend>{locale === "pl" ? "Od czego zaczniesz pracę z tą osobą?" : "Which would you try first with this speaker?"}</legend>
      {(Object.keys(preferenceOptions) as PreferenceChoice[]).map((option) => <label key={option} className="flex items-center gap-2">
        <input type="radio" name={`preference-${review.id}`} checked={choice === option} onChange={() => setChoice(option)} />
        {preferenceOptions[option][locale === "pl" ? 1 : 0]}
      </label>)}
    </fieldset> : null}
    <OriginalProposal locale={locale} review={review} disabled={disabled}
      applyWording={(rewrite) => setAfter({ ...after, rewrite })} />
    <h3 className="m-0 font-semibold">{say(locale, "after")}</h3>
    {coachingFields.map((key) => <label key={key} className="flex flex-col gap-1">
      {say(locale, key)}
      <textarea className={patternInput} value={after[key]} maxLength={2000} disabled={disabled}
        onChange={(e) => setAfter({ ...after, [key]: e.target.value })} />
    </label>)}
    {exercise ? <>
      <InterventionExercise locale={locale} path={path} reviewId={review.id} words={words.map((word) => word.text)}
        voxtral={review.voxtral_example}
        exercise={exercise} onChange={setExercise} onPreview={setExample} existingVersion={existingVersion} targets={targets}
        onBusy={onBusy} disabled={busy} />
      <label className="flex flex-col gap-1">{say(locale, "reason")}
        <textarea className={patternInput} value={reason} maxLength={1200} disabled={disabled}
          onChange={(event) => setReason(event.target.value)} />
      </label>
    </> : null}
    {later.length ? <label className="flex flex-col gap-1">{say(locale, "better")}
      <select className={patternInput} disabled={disabled} value={betterId} onChange={(e) => setBetterId(e.target.value)}>
        <option value="">{say(locale, "choose")}</option>
        {later.map((take) => <option key={take.id} value={take.id}>{caption(locale, take)}</option>)}
      </select>
    </label> : null}
    {review.better_take && betterId === latest?.better_take_id ? <MediaPlayer src={review.better_take.url}
      label={say(locale, "better")} compact onError={onAudioError} /> : null}
    {latest ? <p role="status" className="m-0 text-sm">{say(locale, previous?.decision === "reject" ? "rejected" : "saved")} · {say(locale, "version")} {latest.version}</p> : null}
    <ReviewHistory locale={locale} versions={review.versions} />
    <div className="flex flex-wrap gap-2">
      <button className={action(true)} disabled={!canApprove}
        type="submit">{say(locale, "accept")}</button>
      {exercise ? <button className={action()} disabled={!canReject}
        type="button" onClick={() => submit("reject")}>{say(locale, "reject")}</button> : null}
    </div>
  </form>;
}
