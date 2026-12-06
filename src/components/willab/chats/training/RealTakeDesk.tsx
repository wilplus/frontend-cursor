"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import MediaPlayer from "@/components/results/MediaPlayer";
import TrainingDataPreview from "@/components/admin/ai/TrainingDataPreview";
import InterventionExercise, { audioKey, NO_EXERCISE, sameExerciseTarget, type Example, type Exercise, type Intervention } from "./InterventionExercise";
import ReviewDemonstration, { type CoachVideo } from "./ReviewDemonstration";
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
  backToTakes: ["Back to Takes", "Wróć do ujęć"],
  backToLibrary: ["Back to Library", "Wróć do biblioteki"],
  whole: ["Play the whole Take", "Odtwórz całe ujęcie"],
  clip: ["Play the selected words", "Odtwórz zaznaczony fragment"],
  select: ["Choose a fragment", "Wybierz fragment"],
  first: ["First word", "Pierwsze słowo"],
  last: ["Last word", "Ostatnie słowo"],
  description: ["What did you hear?", "Co słyszysz?"],
  optionalDescription: ["What did you hear? (optional)", "Co słyszysz? (opcjonalnie)"],
  judgement: ["Your judgment", "Twoja ocena"],
  chooseJudgment: ["Choose a judgment", "Wybierz ocenę"],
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
  pickerMiss: ["The Picker passed over this passage.", "Picker pominął ten fragment."],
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
  spot: ["Right spot?", "Trafny fragment?"],
  exercise: ["Right exercise?", "Trafne ćwiczenie?"],
  note: ["Right note?", "Trafna wskazówka?"],
  yes: ["Yes", "Tak"],
  changed: ["Changed", "Zmieniono"],
  skip: ["Skip", "Pomiń"],
  chooseStamp: ["Choose", "Wybierz"],
  wholeChecked: ["I checked the whole recording", "Sprawdziłem całe nagranie"],
  originalExercise: ["Proposed exercise", "Zaproponowane ćwiczenie"],
  blindPass: ["First pass", "Pierwsza ocena"],
  coachingPass: ["Review coaching", "Sprawdź coaching"],
  allReviewed: ["You’ve reviewed all passages.", "Wszystkie fragmenty zostały ocenione."],
  noDrafts: ["No passages marked for feedback or praise.", "Brak fragmentów do poprawy lub pochwały."],
  continueChat: ["Continue in Chat", "Kontynuuj w czacie"],
  openLibrary: ["Open saved example in Library", "Otwórz zapisany przykład w bibliotece"],
  coachingText: ["Coaching text", "Tekst coachingu"],
  praiseText: ["Praise text", "Treść pochwały"],
  rewriteOptional: ["Rephrasing (optional)", "Przeformułowanie (opcjonalne)"],
  rightCoaching: ["Right coaching text and wording?", "Trafny tekst i sformułowanie?"],
  next: ["Next", "Dalej"],
  reviewAndSave: ["Review and save", "Sprawdź i zapisz"],
  approvedExample: ["Saved example", "Zapisany przykład"],
  savingObservation: ["Saving your judgment…", "Zapisuję ocenę…"],
} as const;

type Locale = string;
type Room = "waiting" | "library";
type Take = { id: string; created_at: string; take_index: number | null };
type Coverage = { review_set: string; review_id: string | null };
type Window = { start_ms: number; end_ms: number };
type Word = Window & { text: string };
type Nomination = Window & { id: string };
type Playback = { url: string; duration_ms: number };
type Coaching = { rewrite: string; delivery: string; appraisal: string };
const stampFields = ["spot", "exercise", "note"] as const;
const stampChoices = ["yes", "changed", "skip"] as const;
type Stamps = Record<typeof stampFields[number], typeof stampChoices[number] | "">;
type Review = Window & {
  id: string;
  guided?: boolean;
  voxtral_example?: boolean;
  observation: { description: string; kind: PatternKind; words: string };
  nomination: (Nomination & { relation: string; rewrite: string | null; words: string;
    suggestion: { pattern: string } }) | null;
  proposal?: Coaching & { exercise: Exercise; version: string };
  coaching?: Coaching & { exercise: Exercise; coaching_text: string };
  versions: { version: number; approved: Coaching & { intervention?: Intervention; stamps?: Stamps;
    coaching_text?: string; coaching_text_stamp?: Stamps["note"]; has_coach_video?: boolean };
    better_take_id: string | null }[];
  better_take?: Playback | null;
};
type Detail = {
  take: Take; words: Word[]; playback: Playback;
  reviews: Review[]; better_takes: Take[]; coverage?: Coverage;
  review_moments?: Window[];
  blind_pass_complete?: boolean;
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
  onReviewTake?: (reference: OpenRealTake) => void;
};

const say = (locale: Locale, key: keyof typeof COPY) => COPY[key][locale === "pl" ? 1 : 0];
const action = (primary = false) => `${choiceBubble(primary)} self-start`;
const coachingFields = ["rewrite", "delivery", "appraisal"] as const;
const noExerciseJudgments: PatternKind[] = ["praise", "control"];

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

export function RealTakeQueue({ locale, navigation, initialReference, onChat, onApproved, onReviewTake }: ReviewActions & {
  locale: Locale; navigation: ReactNode; initialReference?: OpenRealTake;
}) {
  const [reference, setReference] = useState<OpenRealTake | null>(initialReference ?? null);
  if (reference) return <RealTakeReview locale={locale} reference={reference} onBack={() => setReference(null)}
    onChat={onChat} onApproved={onApproved} onReviewTake={onReviewTake} />;
  return <>
    {navigation}
    <ReviewCounts locale={locale} />
    <RealTakeList locale={locale} room="waiting" onOpen={onReviewTake ?? setReference} />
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

function useTakeReview(reference: OpenRealTake, withinChat?: boolean, onApproved?: ReviewActions["onApproved"]) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [open, setOpen] = useState(reference.reviewId ?? "");
  const [manual, setManual] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState<ReviewedRealTake>();
  const queue = reviewQueue(detail);
  const firstPass = detail?.blind_pass_complete === false;
  const reviewingMoments = Boolean(withinChat && firstPass && queue.total && !manual);
  const packages = detail?.reviews.filter((r) => r.coaching) ?? [];
  const pending = packages.filter((r) => !r.versions.length);
  const selected = open || (withinChat && !firstPass ? pending[0]?.id ?? "" : "");
  const command = useRef<{ payload: string; id: string } | null>(null);
  const path = `${PATH}/${encodeURIComponent(reference.takeId)}`;
  const load = () => patternRequest<Detail>(`${path}${withinChat ? "?guided=1" : ""}`);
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
        ...values, command_id: command.current.id, frontend_build: process.env.NEXT_PUBLIC_BUILD_ID,
      }, values.action === "observe" && values.guided ? 45_000 : undefined);
      const fresh = await load();
      setDetail(fresh);
      const advance = withinChat && values.guided && fresh.blind_pass_complete !== undefined;
      setOpen(advance ? "" : response.review_id);
      if (advance) setManual(false);
      command.current = null;
      const saved = fresh.reviews.find((item) => item.id === response.review_id)?.versions.at(-1);
      if (values.action === "approve" && saved?.version === response.version) {
        const savedReference = { takeId: reference.takeId, reviewId: response.review_id };
        if (saved.approved.intervention?.decision === "reject") {
          setAccepted((current) => current?.reviewId === response.review_id ? undefined : current);
        } else {
          if (advance) setAccepted(savedReference);
          onApproved?.(savedReference);
        }
      }
    } catch {
      setError(true);
    } finally { setBusy(false); }
  }
  const review = firstPass ? undefined : detail?.reviews.find((r) => r.id === selected);
  const targets = detail?.matched_feedback?.version === MIC_FEEDBACK_VERSION ? detail.matched_feedback.targets : undefined;
  const [previewing, setPreviewing] = useState(false);
  const refreshAudio = () => {
    void load().then(setDetail).catch(() => { setDetail(null); setError(true); });
  };
  return { detail, open, setOpen, manual, setManual, busy, error, setError, accepted, queue, firstPass, reviewingMoments,
    packages, pending, path, load, setDetail, review, targets, previewing, setPreviewing, save, refreshAudio };
}

export function RealTakeReview({ locale, reference, onBack, onChat, onApproved, onReviewTake, withinChat }: ReviewActions & {
  locale: Locale; reference: OpenRealTake; onBack: () => void; withinChat?: boolean;
}) {
  const state = useTakeReview(reference, withinChat, onApproved);
  const { detail, busy, error, accepted, manual, review, firstPass, open, previewing, setManual, setOpen } = state;
  const backLabel = review?.coaching ? (withinChat ? "backToTakes" : "backToLibrary") : "back";
  return <div className="flex flex-col gap-3">
    <button type="button" className={action()} disabled={busy || previewing}
      onClick={manual && !review ? () => setManual(false) : onBack}>{say(locale, backLabel)}</button>
    {!detail && !error ? <p role="status">{say(locale, "loading")}</p> : null}
    {detail ? <>
      <h2 className="m-0 text-lg font-semibold">{caption(locale, detail.take)}</h2>
      {accepted && <Bubble role="status">{say(locale, "saved")}{" "}<a className="underline"
        href={`/admin/ai?tab=library&take=${encodeURIComponent(accepted.takeId)}&review=${encodeURIComponent(accepted.reviewId)}`}>
        {say(locale, "openLibrary")}</a></Bubble>}
      {!firstPass && !withinChat && detail.reviews.length ? <label className="flex flex-col gap-1">
        {say(locale, "previous")}
        <select className={patternInput} value={open} disabled={busy || previewing} onChange={(event) => {
          setOpen(event.target.value);
          setManual(false);
        }}>
          <option value="">{say(locale, withinChat ? "chooseStamp" : "select")}</option>
          {detail.reviews.map((r) => <option key={r.id} value={r.id}>{r.observation.words}</option>)}
        </select>
      </label> : null}
      {review && !review.coaching && onChat ? <button type="button" className={action()} disabled={busy || previewing}
        onClick={() => onChat({ takeId: reference.takeId, reviewId: review.id })}>
        {withinChat ? (locale === "pl" ? "Omów na czacie" : "Discuss in Chat") : "Chat"}
      </button> : null}
      <TakeReviewBody locale={locale} reference={reference} detail={detail} state={state} withinChat={withinChat}
        onChat={onChat} onReviewTake={onReviewTake} />
    </> : null}
    {error ? <Bubble role="alert">{say(locale, "failed")}</Bubble> : null}
    {!detail && error ? <button type="button" className={action()} onClick={() => {
      state.setError(false);
      void state.load().then(state.setDetail).catch(() => state.setError(true));
    }}>{say(locale, "retry")}</button> : null}
  </div>;
}

function TakeReviewBody({ locale, reference, detail, state, withinChat, onChat, onReviewTake }: ReviewActions & {
  locale: Locale; reference: OpenRealTake; detail: Detail; state: ReturnType<typeof useTakeReview>; withinChat?: boolean;
}) {
  const { review, path, targets, busy, previewing, setPreviewing, save, refreshAudio, packages, pending, queue } = state;
  if (review) {
    const words = detail.words.filter((word) => word.end_ms > review.start_ms && word.start_ms < review.end_ms);
    const props = { locale, path, words, review, playback: detail.playback, targets, busy, previewing,
      onBusy: setPreviewing, onSave: save, onAudioError: refreshAudio };
    const key = `${review.id}/${review.versions.length}`;
    if (review.coaching) return <GuidedCoachingReview key={key} {...props} draft={review.coaching}
      onChat={onChat ? () => onChat({ takeId: reference.takeId, reviewId: review.id }) : undefined}
      position={withinChat ? { current: packages.length - pending.length + Number(pending.includes(review)), total: packages.length } : undefined} />;
    return <ApprovedReview key={key} {...props} later={detail.better_takes} coverage={detail.coverage} />;
  }
  if (state.reviewingMoments) return <MomentReviewQueue locale={locale} detail={detail} queue={queue} busy={busy} onSave={save}
    onAudioError={refreshAudio} onManual={() => state.setManual(true)} />;
  if (state.firstPass && !withinChat && onReviewTake) return <button type="button" className={action(true)} onClick={() => onReviewTake(reference)}>
    {say(locale, "continueChat")}</button>;
  if (withinChat && detail.blind_pass_complete === true) return <>
    <p role="status" className="m-0">{say(locale, "allReviewed")}</p>
    {packages.length ? <label className="flex flex-col gap-1">{say(locale, "previous")}
      <select className={patternInput} value="" onChange={(event) => state.setOpen(event.target.value)}>
        <option value="" disabled>{say(locale, "chooseStamp")}</option>
        {packages.map((item) => <option key={item.id} value={item.id}>{item.observation.words}</option>)}
      </select>
    </label> : <p className="m-0 text-sm text-muted-foreground">{say(locale, "noDrafts")}</p>}
    <TrainingDataPreview key={reference.takeId} pl={locale === "pl"} reference={{ takeId: reference.takeId }} disabled={busy} />
  </>;
  return <BlindReview locale={locale} detail={detail} initialPassage={queue.initialPassage}
    busy={busy} guided={Boolean(withinChat)} onSave={save} onAudioError={refreshAudio} />;
}

function accuracyLabel(ms: number) {
  const seconds = ms / 1000;
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, "0")}`;
}

function momentKey(window: Window) {
  return `${window.start_ms}/${window.end_ms}`;
}

function reviewQueue(detail: Detail | null) {
  const moments = detail?.review_moments ?? [];
  const saved = new Set(detail?.reviews.map(momentKey));
  const pending = moments.filter((moment) => !saved.has(momentKey(moment)));
  return { total: moments.length, pending, initialPassage: pending[0] ?? moments[0] };
}

function SelectedClip({ playback, window, label, onError }: {
  playback: Playback; window: Window; label: string; onError: () => void;
}) {
  return <MediaPlayer key={momentKey(window)} src={playback.url} compact label={label}
    startOffsetMs={window.start_ms} durationMs={window.end_ms - window.start_ms} onError={onError} />;
}

type ObservationFormProps = {
  locale: Locale; detail: Detail; busy: boolean;
  onSave: (values: Record<string, unknown>) => Promise<void>; onAudioError: () => void;
};

function MomentReviewQueue({ onManual, queue: { total, pending }, ...form }: ObservationFormProps & {
  onManual: () => void; queue: ReturnType<typeof reviewQueue>;
}) {
  const next = pending[0];
  return <div className="flex flex-col gap-3">
    <p role="status" className="m-0 text-sm text-muted-foreground">
      {say(form.locale, "blindPass")} · {total - pending.length} / {total}
    </p>
    {next ? <BlindReview key={momentKey(next)} {...form} moment={next} guided /> : null}
    <button type="button" className={action()} disabled={form.busy} onClick={onManual}>
      {say(form.locale, "select")}
    </button>
  </div>;
}

function initialWordSelection(words: Word[], passage?: Window) {
  if (passage) {
    const first = words.findIndex((word) => word.end_ms > passage.start_ms);
    const last = words.findLastIndex((word) => word.start_ms < passage.end_ms);
    if (first >= 0 && last >= first) return { first, last };
  }
  return { first: 0, last: 0 };
}

function BlindReview({ locale, detail, busy, onSave, onAudioError, moment, initialPassage, guided }: ObservationFormProps & {
  moment?: Window; initialPassage?: Window; guided?: boolean;
}) {
  const [{ first, last }, setSelection] = useState(() => initialWordSelection(detail.words, initialPassage));
  const [kind, setKind] = useState<PatternKind | "">("");
  const [description, setDescription] = useState("");
  const { words, playback } = detail;
  const start = moment?.start_ms ?? words[first].start_ms;
  const end = moment?.end_ms ?? words[last].end_ms;
  const selected = words.filter((word) => word.end_ms > start && word.start_ms < end);
  const noteOptional = guided === true && (kind === "control" || kind === "unsure");
  const ready = kind !== "" && (noteOptional || description.trim() !== "");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (ready) void onSave({ action: "observe", blind: true, ...(guided ? { guided } : {}), start_ms: start, end_ms: end, kind, description });
  };
  return <form className="flex flex-col gap-3" onSubmit={submit}>
    <details>
      <summary className="cursor-pointer text-sm">{say(locale, "whole")}</summary>
      <MediaPlayer src={playback.url} label={say(locale, "whole")} onError={onAudioError} compact />
    </details>
    {!moment ? <div className="grid gap-2 sm:grid-cols-2">
      {(["first", "last"] as const).map((field) => <label key={field} className="flex min-w-0 flex-col gap-1">
        {say(locale, field)}
        <select className={patternInput} disabled={busy} value={field === "first" ? first : last}
          onChange={(event) => {
            const index = Number(event.target.value);
            setSelection((current) => field === "first"
              ? { first: index, last: Math.max(index, current.last) }
              : { first: Math.min(index, current.first), last: index });
          }}>
          {words.map((word, index) => <option key={index} value={index}>
            {accuracyLabel(word.start_ms)} {word.text}
          </option>)}
        </select>
      </label>)}
    </div> : null}
    <p className="m-0 break-words">{selected.map((w) => w.text).join(" ")}</p>
    <SelectedClip playback={detail.playback} window={{ start_ms: start, end_ms: end }}
      onError={onAudioError} label={say(locale, "clip")} />
    <label className="flex flex-col gap-1">{say(locale, "judgement")}
      <select className={patternInput} value={kind} disabled={busy} onChange={(e) => setKind(e.target.value as PatternKind)}>
        <option value="" disabled>{say(locale, "chooseJudgment")}</option>
        {(["error", "praise", "control", "unsure"] as const).map((name) =>
          <option key={name} value={name}>{say(locale, name)}</option>)}
      </select>
    </label>
    <label className="flex flex-col gap-1">{say(locale, noteOptional ? "optionalDescription" : "description")}
      <textarea className={patternInput} disabled={busy} required={kind !== "" && !noteOptional}
        value={description} maxLength={2000} onChange={(e) => setDescription(e.target.value)} />
    </label>
    <button className={action(true)} disabled={busy || !ready} type="submit">{say(locale, busy ? "savingObservation" : "save")}</button>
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
        {review.coaching && !nomination ? <p className="m-0 text-sm">{say(locale, "pickerMiss")}</p> : null}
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
          <div>{[approved.coaching_text, approved.rewrite, approved.delivery, approved.appraisal, approved.intervention?.exercise.line, approved.intervention?.exercise.instruction,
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

function isValidExercise(exercise?: Exercise) {
  return !exercise || exercise.tool === "none" || Boolean(
    exercise.line.trim() && exercise.instruction.trim() && exercise.goal.trim()
    && (exercise.tool !== "pause" || exercise.pause_after !== null),
  );
}

function useTrainingChoices(reviewId: string, saved: Stamps | undefined, exercise: Exercise | undefined, coverage?: Coverage) {
  const noteApplies = Boolean(exercise && exercise.tool !== "none");
  const [stamps, setStamps] = useState<Stamps>({
    spot: saved?.spot ?? "",
    exercise: saved?.exercise ?? "",
    note: noteApplies ? saved?.note ?? "" : "skip",
  });
  const wasChecked = coverage?.review_id === reviewId;
  const [wholeChecked, setWholeChecked] = useState(wasChecked);
  function changeExercise(next: Exercise) {
    if (!exercise) return;
    const targetChanged = !sameExerciseTarget(exercise, next);
    const noteChanged = targetChanged || next.instruction !== exercise.instruction || next.line !== exercise.line;
    setStamps((current) => ({
      ...current,
      exercise: targetChanged ? "" : current.exercise,
      note: next.tool === "none" ? "skip" : noteChanged ? "" : current.note,
    }));
  }
  const changed = wholeChecked !== wasChecked || stampFields.some((field) => stamps[field] !== saved?.[field]);
  const approval = {
    stamps,
    ...(coverage && (wholeChecked || wasChecked)
      ? { coverage_fingerprint: wholeChecked ? coverage.review_set : null }
      : {}),
  };
  return {
    stamps, approval, changed, noteApplies, wholeChecked, setWholeChecked, changeExercise,
    coverageAvailable: Boolean(coverage),
    ready: stampFields.every((field) => stamps[field]),
    setStamp: (field: keyof Stamps, value: Stamps[keyof Stamps]) => setStamps((current) => ({ ...current, [field]: value })),
  };
}

function TrainingChoices({ locale, disabled, training }: {
  locale: Locale; disabled: boolean; training: ReturnType<typeof useTrainingChoices>;
}) {
  return <>
    <div className="grid gap-2 sm:grid-cols-3">
      {stampFields.map((field) => <label key={field} className="flex flex-col gap-1">
        {say(locale, field)}
        <select className={patternInput} value={training.stamps[field]} disabled={disabled || (field === "note" && !training.noteApplies)}
          onChange={(event) => training.setStamp(field, event.target.value as Stamps[typeof field])}>
          <option value="" disabled>{say(locale, "chooseStamp")}</option>
          {stampChoices.map((choice) => <option key={choice} value={choice}>{say(locale, choice)}</option>)}
        </select>
      </label>)}
    </div>
    {training.coverageAvailable ? <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={training.wholeChecked} disabled={disabled}
        onChange={(event) => training.setWholeChecked(event.target.checked)} />
      {say(locale, "wholeChecked")}
    </label> : null}
  </>;
}

function StampChoice({ locale, label, value, disabled, onChange }: {
  locale: Locale; label: keyof typeof COPY; value: Stamps["note"]; disabled: boolean; onChange: (value: Stamps["note"]) => void;
}) {
  return <label className="flex flex-col gap-1">{say(locale, label)}
    <select className={patternInput} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value as Stamps["note"])}>
      <option value="" disabled>{say(locale, "chooseStamp")}</option>
      {stampChoices.map((choice) => <option key={choice} value={choice}>{say(locale, choice)}</option>)}
    </select>
  </label>;
}

function useCoachingPackage(review: Review, draft: NonNullable<Review["coaching"]>) {
  const latest = review.versions.at(-1);
  const previous = latest?.approved.intervention;
  const praise = review.observation.kind === "praise";
  const [exercise, setExercise] = useState(praise ? NO_EXERCISE : previous?.exercise ?? draft.exercise);
  const [coachingText, setCoachingText] = useState(latest?.approved.coaching_text ?? draft.coaching_text);
  const [rewrite, setRewrite] = useState(praise ? "" : latest?.approved.rewrite ?? draft.rewrite);
  const [textStamp, setTextStamp] = useState<Stamps["note"]>(latest?.approved.coaching_text_stamp ?? "");
  const [example, setExample] = useState<Example | null>(null);
  const [video, setVideo] = useState<CoachVideo | null>();
  const training = useTrainingChoices(review.id, latest?.approved.stamps, exercise);
  function updateExercise(candidate: Exercise) {
    const next = candidate.tool === "none" ? NO_EXERCISE : candidate;
    if (audioKey(next) !== audioKey(exercise)) setExample(null);
    training.changeExercise(next);
    setExercise(next);
  }
  return { latest, previous, praise, exercise, updateExercise, coachingText, rewrite, textStamp, setTextStamp,
    setCoachingText: (text: string) => { setCoachingText(text); setTextStamp(""); },
    setRewrite: (text: string) => { setRewrite(text); setTextStamp(""); }, example, setExample, video, setVideo, training };
}

type CoachingPackage = ReturnType<typeof useCoachingPackage>;

function coachingChanged(value: CoachingPackage) {
  const { latest, previous, training, example, video, textStamp, coachingText, rewrite, exercise } = value;
  return !latest || previous?.decision === "reject" || training.changed || Boolean(example) || video !== undefined
    || latest.approved.coaching_text_stamp !== textStamp || latest.approved.coaching_text !== coachingText.trim()
    || latest.approved.rewrite !== rewrite.trim() || JSON.stringify(previous?.exercise) !== JSON.stringify(exercise);
}

function CoachingFields({ step, locale, path, review, tokens, targets, editor, locked, onChat, onBusy }: {
  step: number; locale: Locale; path: string; review: Review; tokens: string[]; targets?: FeedbackTargets;
  editor: CoachingPackage; locked: boolean; onChat?: () => void; onBusy: (busy: boolean) => void;
}) {
  const { training, exercise, latest, praise, coachingText, rewrite, textStamp } = editor;
  if (step === 0) return <>
    <OriginalProposal locale={locale} review={review} disabled={locked} applyWording={editor.setRewrite} />
    <StampChoice locale={locale} label="spot" value={training.stamps.spot} disabled={locked} onChange={(value) => training.setStamp("spot", value)} />
    {onChat && <DiscussButton locale={locale} onChat={onChat} disabled={locked} />}
  </>;
  if (step === 1) return <>
    <label className="flex flex-col gap-1">{say(locale, praise ? "praiseText" : "coachingText")}
      <textarea className={patternInput} value={coachingText} maxLength={2000} disabled={locked}
        onChange={(event) => editor.setCoachingText(event.target.value)} />
    </label>
    {!praise && <label className="flex flex-col gap-1">{say(locale, "rewriteOptional")}
      <textarea className={patternInput} value={rewrite} maxLength={2000} disabled={locked}
        onChange={(event) => editor.setRewrite(event.target.value)} />
    </label>}
    <StampChoice locale={locale} label="rightCoaching" value={textStamp} disabled={locked} onChange={editor.setTextStamp} />
  </>;
  if (step === 2) return <>
    <InterventionExercise locale={locale} path={path} reviewId={review.id} words={tokens} exercise={exercise}
      fieldsOnly forceNoExercise={praise} targets={targets} onBusy={onBusy} disabled={locked}
      onChange={editor.updateExercise} onPreview={editor.setExample} />
    <StampChoice locale={locale} label="exercise" value={training.stamps.exercise} disabled={locked} onChange={(value) => training.setStamp("exercise", value)} />
    {training.noteApplies && <StampChoice locale={locale} label="note" value={training.stamps.note} disabled={locked} onChange={(value) => training.setStamp("note", value)} />}
  </>;
  if (step !== 4) return null;
  return <>
    <h3 className="m-0 font-semibold">{say(locale, latest ? "approvedExample" : "reviewAndSave")}</h3>
    <p className="m-0 whitespace-pre-wrap">{coachingText}</p>
    {rewrite && <p className="m-0 whitespace-pre-wrap">{rewrite}</p>}
    {exercise.instruction && <p className="m-0 whitespace-pre-wrap">{exercise.instruction}</p>}
    <ReviewHistory locale={locale} versions={review.versions} />
  </>;
}

function DiscussButton({ locale, onChat, disabled }: { locale: Locale; onChat: () => void; disabled: boolean }) {
  return <button className={action()} disabled={disabled} type="button" onClick={onChat}>
    {locale === "pl" ? "Omów na czacie" : "Discuss in Chat"}
  </button>;
}

function saveCoaching(review: Review, value: CoachingPackage, onSave: ObservationFormProps["onSave"]) {
  const { latest, previous, coachingText, textStamp, rewrite, training, exercise, example, video } = value;
  void onSave({
    action: "approve", guided: true, review_id: review.id, version: (latest?.version ?? 0) + 1,
    coaching_text: coachingText, coaching_text_stamp: textStamp, rewrite, ...training.approval,
    delivery: latest?.approved.delivery ?? "", appraisal: latest?.approved.appraisal ?? "",
    better_take_id: latest?.better_take_id ?? null,
    intervention: { exercise, decision: "approve", reason: previous?.reason ?? "", ...(example ? { example } : {}) },
    ...(exercise.tool === "none" && video !== undefined ? { coach_video: video } : {}),
  });
}

function GuidedCoachingReview({ locale, path, words, review, draft, playback, targets, busy, previewing, onBusy,
  onSave, onAudioError, onChat, position }: {
  locale: Locale; path: string; words: Word[]; review: Review; draft: NonNullable<Review["coaching"]>; playback: Playback;
  targets?: FeedbackTargets; busy: boolean; previewing: boolean; onBusy: (busy: boolean) => void;
  onSave: ObservationFormProps["onSave"]; onAudioError: () => void; onChat?: () => void;
  position?: { current: number; total: number };
}) {
  const editor = useCoachingPackage(review, draft);
  const { latest, previous, training, exercise, textStamp, coachingText, example, video } = editor;
  const [step, setStep] = useState(latest?.approved.coaching_text_stamp ? 4 : 0);
  const [rejectReason, setRejectReason] = useState("");
  const locked = busy || previewing;
  const valid = isValidExercise(exercise);
  const textReady = textStamp === "skip" || Boolean(textStamp && coachingText.trim());
  const stepReady = [training.stamps.spot, textReady, valid && training.stamps.exercise && training.stamps.note, true][step];
  const canSave = training.ready && textReady && valid && coachingChanged(editor);
  const savedExample = previous?.has_example && audioKey(previous.exercise) === audioKey(exercise) ? latest?.version : undefined;
  const tokens = words.map((word) => word.text);
  return <section className="flex flex-col gap-3">
    {position && <p className="m-0 text-sm text-muted-foreground">
      {say(locale, "coachingPass")} · {position.current} / {position.total}
    </p>}
    {latest && <p role="status" className="m-0 text-sm">
      {say(locale, previous?.decision === "reject" ? "rejected" : "saved")} · {say(locale, "version")} {latest.version}
    </p>}
    <p className="m-0 break-words">{review.observation.words}</p>
    <SelectedClip playback={playback} window={review} onError={onAudioError} label={say(locale, "clip")} />
    <Bubble>{say(locale, "observation")} · {say(locale, review.observation.kind)}{"\n"}{review.observation.description}</Bubble>
    <CoachingFields step={step} locale={locale} path={path} review={review} tokens={tokens} targets={targets}
      editor={editor} locked={locked} onChat={onChat} onBusy={onBusy} />
    {step === 0 && <details className="text-sm">
      <summary className="cursor-pointer">{say(locale, "reject")}</summary>
      <label className="my-2 flex flex-col gap-1">{say(locale, "reason")}
        <textarea className={patternInput} value={rejectReason} maxLength={1200} disabled={locked}
          onChange={(event) => setRejectReason(event.target.value)} />
      </label>
      <button type="button" className={action()} disabled={locked || !rejectReason.trim()} onClick={() => void onSave({
        action: "approve", guided: true, review_id: review.id, version: (latest?.version ?? 0) + 1,
        intervention: { exercise: draft.exercise, decision: "reject", reason: rejectReason },
      })}>{say(locale, "reject")}</button>
    </details>}
    <ReviewDemonstration active={step === 3 || (step === 4 && Boolean(latest))} locale={locale} path={path} reviewId={review.id}
      exercise={exercise} exactLine={tokens.join(" ")} voxtral={step === 3 && Boolean(review.voxtral_example)}
      example={example} onExample={editor.setExample} savedExample={savedExample} video={video} onVideo={editor.setVideo}
      savedVideo={latest?.approved.has_coach_video ? latest.version : undefined} disabled={busy} onBusy={onBusy} />
    <CoachingNavigation locale={locale} step={step} locked={locked} nextReady={Boolean(stepReady)}
      canSave={canSave} setStep={setStep} onSave={() => saveCoaching(review, editor, onSave)}
      onChat={latest && position ? onChat : undefined} />
  </section>;
}

function CoachingNavigation({ locale, step, locked, nextReady, canSave, setStep, onSave, onChat }: {
  locale: Locale; step: number; locked: boolean; nextReady: boolean; canSave: boolean;
  setStep: (step: number) => void; onSave: () => void; onChat?: () => void;
}) {
  return <div className="flex flex-wrap gap-2">
    {step > 0 && <button type="button" className={action()} disabled={locked} onClick={() => setStep(step - 1)}>{say(locale, "back")}</button>}
    {step < 4 ? <button type="button" className={action(true)} disabled={locked || !nextReady} onClick={() => setStep(step + 1)}>{say(locale, "next")}</button>
      : <button type="button" className={action(true)} disabled={locked || !canSave} onClick={onSave}>{say(locale, "accept")}</button>}
    {step === 4 && onChat && <DiscussButton locale={locale} onChat={onChat} disabled={locked} />}
  </div>;
}

function ApprovedReview({ locale, path, words, review, playback, later, coverage, targets, busy, previewing, onBusy, onSave, onAudioError }: {
  locale: Locale; path: string; words: Word[]; review: Review; playback: Playback; later: Take[]; busy: boolean; coverage?: Coverage;
  targets?: FeedbackTargets; previewing: boolean; onBusy: (busy: boolean) => void;
  onSave: (values: Record<string, unknown>) => Promise<void>; onAudioError: () => void;
}) {
  const latest = review.versions.at(-1);
  const previous = latest?.approved.intervention;
  const [after, setAfter] = useState<Coaching>(() => {
    const source = latest?.approved ?? review.proposal;
    const delivery = source?.delivery ?? "";
    const copiedInstruction = !latest && delivery.trim() === review.proposal?.exercise.instruction.trim();
    return { rewrite: source?.rewrite ?? "", delivery: copiedInstruction ? "" : delivery, appraisal: source?.appraisal ?? "" };
  });
  const forceNoExercise = noExerciseJudgments.includes(review.observation.kind);
  const [exercise, setExercise] = useState(forceNoExercise ? NO_EXERCISE : previous?.exercise ?? review.proposal?.exercise);
  const [example, setExample] = useState<Example | null>(null);
  const [reason, setReason] = useState(previous?.reason ?? "");
  const [betterId, setBetterId] = useState(latest?.better_take_id ?? "");
  const disabled = busy || previewing;
  const valid = isValidExercise(exercise);
  const changed = isChanged(after, { exercise, reason, betterId, example }, latest);
  const training = useTrainingChoices(review.id, latest?.approved.stamps, exercise, coverage);
  const canApprove = !disabled && valid && training.ready
    && (changed || training.changed || previous?.decision === "reject");
  const canReject = !disabled && valid && Boolean(reason.trim()) && (changed || previous?.decision !== "reject");
  const existingVersion = previous?.has_example && exercise && audioKey(previous.exercise) === audioKey(exercise)
    ? latest?.version : undefined;
  function submit(decision: Intervention["decision"]) {
    void onSave({ action: "approve", review_id: review.id, version: (latest?.version ?? 0) + 1,
      ...after, better_take_id: decision === "approve" ? betterId || null : null,
      ...(decision === "approve" ? training.approval : {}),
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
        exercise={exercise} onChange={(next) => { training.changeExercise(next); setExercise(next); }} onPreview={setExample} existingVersion={existingVersion} targets={targets}
        onBusy={onBusy} disabled={busy} forceNoExercise={forceNoExercise} />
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
    <TrainingChoices locale={locale} disabled={disabled} training={training} />
    <div className="flex flex-wrap gap-2">
      <button className={action(true)} disabled={!canApprove}
        type="submit">{say(locale, "accept")}</button>
      {exercise ? <button className={action()} disabled={!canReject}
        type="button" onClick={() => submit("reject")}>{say(locale, "reject")}</button> : null}
    </div>
  </form>;
}
