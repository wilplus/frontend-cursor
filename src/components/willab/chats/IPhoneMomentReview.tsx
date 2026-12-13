"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { fetchCoachMoment } from "@/services/api/coachMoment";
import { readPractiseOffered } from "@/services/api/consentChoices";
import { useBackDismiss } from "../useBackDismiss";
import { useInChatMomentQuote } from "./ChatTakeRecording";
import { clipTimeRange } from "./ClipReplyContext";
import IPhoneNavigation from "./IPhoneNavigation";
import IPhoneInlineButton from "./IPhoneInlineButton";
import { IPHONE_MOMENT_COPY } from "./iPhoneMomentCopy";
import type { IPhoneMoment, ReviewClip, SaveMomentTry } from "./IPhoneMomentHost";
import { useMomentAttempt } from "./useMomentAttempt";
import { useMomentPlayback } from "./useMomentPlayback";

type Page = "moment" | "feedback" | "prepare" | "attempt" | "complete" | "transcript" | "example";
type Action = { title: string; run: () => void };
function clock(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function ReviewFrame({ title, back, onBack, more, options, heading, children }: {
  title: string; back: string; onBack: () => void; more: string; options: Action[]; heading: string; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const node = dialog.current;
    const origin = document.activeElement;
    node?.showModal?.();
    return () => { node?.close?.(); if (origin instanceof HTMLElement && origin.isConnected) origin.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => { headingRef.current?.focus({ preventScroll: true }); }, [heading]);
  return createPortal(<dialog ref={dialog} aria-labelledby="iphone-moment-heading" aria-modal="true"
    onCancel={event => { event.preventDefault(); onBack(); }}
    className="iphone-moment-dialog fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-background p-0 text-foreground">
    <div className="flex h-full flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center px-2"><div className="min-w-0 flex-1">
        <IPhoneNavigation title={title} backLabel={back} onBack={onBack} /></div>
        {options.length > 0 && <label aria-label={more} className="relative grid size-11 shrink-0 place-items-center">
          <span aria-hidden className="text-2xl leading-none">•••</span>
          <select aria-label={more} value="" className="absolute inset-0 h-full w-full opacity-0"
            onChange={e => { const item = options[Number(e.currentTarget.value)]; e.currentTarget.value = ""; item?.run(); }}>
            <option disabled value="">{more}</option>
            {options.map((action, index) => <option key={action.title} value={index}>{action.title}</option>)}
          </select>
        </label>}
      </div>
      <section data-moment-page className="flex min-h-0 flex-1 flex-col px-5 pb-3">
        <h1 ref={headingRef} id="iphone-moment-heading" tabIndex={-1}
          className="mt-8 break-words text-[2rem] leading-tight font-bold tracking-tight outline-none">{heading}</h1>
        {children}
      </section>
    </div>
  </dialog>, document.body);
}

function useReviewClip(moment: IPhoneMoment) {
  const [clip, setClip] = useState(moment.clip);
  const [clipFailed, setClipFailed] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (moment.clip && !reload) return;
    let current = true;
    setClipFailed(false);
    void fetchCoachMoment(moment.reference).catch(() => null).then(result => {
      if (current) { setClip(result ?? undefined); setClipFailed(!result); }
    });
    return () => { current = false; };
  }, [moment, reload]);
  return { clip, clipFailed, retryClip() { setClip(undefined); setReload(v => v + 1); } };
}

type Copy = (typeof IPHONE_MOMENT_COPY)[keyof typeof IPHONE_MOMENT_COPY];
type Capture = ReturnType<typeof useMomentAttempt>;
type Player = ReturnType<typeof useMomentPlayback>;
function secondaryActions(page: Page, copy: Copy, moment: IPhoneMoment, capture: Capture, saving: boolean,
  feedback: string | undefined, quote: string | undefined, visit: (page: Page) => void, reset: () => void, back: () => void, close: () => void) {
  const options: Action[] = [];
  if (page === "moment" && feedback) options.push({ title: copy.read, run: () => visit("feedback") });
  if (["moment", "feedback"].includes(page) && quote) options.push({ title: copy.transcript, run: () => visit("transcript") });
  if (["feedback", "prepare"].includes(page) && capture.phase === "idle") {
    options.push({ title: copy.replay, run: () => visit("moment") });
    if (moment.onViewSource) options.push({ title: copy.source, run: () => { close(); moment.onViewSource?.(quote); } });
    if (moment.example) options.push({ title: copy.example, run: () => visit("example") });
  }
  if (capture.phase === "recording") options.push({ title: copy.discardAction, run: back });
  if (page === "attempt" && !saving) options.push({ title: copy.again, run: () => { if (capture.saved || window.confirm(copy.discard)) reset(); } });
  if (page === "complete") options.push({ title: copy.playAgain, run: () => visit("attempt") }, { title: copy.again, run: reset });
  return options;
}

function pageTitle(page: Page, copy: Copy, moment: IPhoneMoment, clip: ReviewClip | undefined, recording: boolean) {
  const take = clip?.takeIndex ?? moment.takeIndex;
  const title = ["moment", "feedback", "transcript"].includes(page) ? take == null ? "Take" : "Take " + take : copy.practice;
  const heading = { moment: copy.original, feedback: copy.feedback, prepare: moment.cue || (recording ? copy.recording : copy.prepare),
    attempt: copy.attempt, complete: copy.complete, transcript: copy.transcript, example: copy.example }[page];
  return { title, heading };
}

function MomentContent({ page, copy, clip, quote, feedback, capture, example, recording }: {
  page: Page; copy: Copy; clip?: ReviewClip; quote?: string; feedback?: string; capture: Capture; example?: ReactNode; recording: boolean;
}) {
  return <>
    {clip && ["moment", "feedback", "transcript"].includes(page) && <p className="text-sm text-muted-foreground">
      {copy.originalLabel} · {clipTimeRange(clip.startOffsetMs, clip.durationMs)}</p>}
    {["moment", "prepare", "transcript"].includes(page) && quote && <blockquote className="whitespace-pre-wrap">{quote}</blockquote>}
    {page === "transcript" && !quote && <p>{copy.noQuote}</p>}
    {page === "feedback" && <p className="whitespace-pre-wrap">{feedback}</p>}
    {page === "example" && example}
    {recording && <p className="font-mono text-3xl tabular-nums">{clock(capture.seconds * 1000)}</p>}
    {page === "complete" && <p>{copy.saved}</p>}
  </>;
}

function playbackSource(page: Page, clip: ReviewClip | undefined, capture: Capture, localUrl?: string) {
  if (page === "moment") return { source: clip?.src, start: clip?.startOffsetMs ?? 0, duration: clip?.durationMs ?? 0 };
  return { source: page === "attempt" ? localUrl : undefined, start: 0, duration: capture.attempt?.durationMs ?? 0 };
}

function actionStatus(page: Page, copy: Copy, capture: Capture, clipFailed: boolean, audio: Player, save: string) {
  if (capture.error) return copy[capture.error];
  if (page === "moment" && clipFailed || audio.failed) return copy.clipError;
  if (save === "failed") return copy.saveError;
  return null;
}

function primaryDisabled(page: Page, capture: Capture, permitted: boolean, loading: boolean, save: string, localUrl?: string) {
  if (page === "moment") return loading;
  if (page === "prepare") return !permitted || ["opening", "stopping"].includes(capture.phase);
  return page === "attempt" && (save === "saving" || !localUrl);
}

function useReviewPages(initial: Page, close: () => void) {
  const [pages, setPages] = useState<Page[]>([initial]);
  const visit = useCallback((next: Page) => setPages(old => old.at(-1) === next ? old : [...old, next]), []);
  const resume = (next: Page) => setPages(old => {
    const index = old.lastIndexOf(next);
    return index < 0 ? [next] : old.slice(0, index + 1);
  });
  const goBack = () => {
    if (pages.length === 1) close();
    else setPages(old => old.slice(0, -1));
  };
  return { page: pages[pages.length - 1], parent: pages.at(-2), visit, resume, goBack };
}

function afterOriginal(parent: Page | undefined, feedback?: string, canPractise?: boolean): Page {
  if (parent === "prepare" || parent === "feedback") return parent;
  if (feedback) return "feedback";
  return canPractise ? "prepare" : "transcript";
}

export default function IPhoneMomentReview({ moment, held, onSave, onClose }: {
  moment: IPhoneMoment; held: boolean; onSave: SaveMomentTry; onClose: () => void;
}) {
  const copy = IPHONE_MOMENT_COPY[useUiLocale()];
  const { page, parent, visit, resume, goBack } = useReviewPages(moment.start ?? "moment", onClose);
  const { clip, clipFailed, retryClip } = useReviewClip(moment);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [save, setSave] = useState<"idle" | "saving" | "failed">("idle");
  const saving = useRef(false);
  const mounted = useRef(true);
  const capture = useMomentAttempt(held);
  const [localUrl, setLocalUrl] = useState<string>();
  const readQuote = useInChatMomentQuote(moment.reference);
  const quote = moment.quote || clip?.quote || readQuote;
  const feedback = moment.feedback?.trim() || moment.cue?.trim();
  const permitted = allowed === true && moment.reference.practise && !clip?.listenOnly;
  const pending = useRef(0);
  async function eligible() {
    const id = ++pending.current;
    const current = await fetchCoachMoment(moment.reference).catch(() => null);
    if (!mounted.current || id !== pending.current) return false;
    if (current && !current.listenOnly) return true;
    if (current?.listenOnly) setAllowed(false);
    retryClip();
    resume("moment");
    return false;
  }
  const recording = capture.phase === "recording" || capture.phase === "stopping";
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let current = true;
    void readPractiseOffered().then(ok => { if (current) setAllowed(ok); }).catch(() => { if (current) setAllowed(false); });
    return () => { current = false; };
  }, []);
  useEffect(() => {
    if (!capture.attempt) { setLocalUrl(undefined); return; }
    const url = URL.createObjectURL(capture.attempt.audio);
    setLocalUrl(url); visit("attempt");
    return () => URL.revokeObjectURL(url);
  }, [capture.attempt, visit]);

  async function saveAttempt() {
    if (capture.saved) { resume("complete"); return; }
    if (!capture.attempt || saving.current) return;
    saving.current = true; setSave("saving");
    const ok = await eligible() && await onSave(moment, capture.attempt).catch(() => false);
    saving.current = false;
    if (!mounted.current) return;
    if (!ok) { setSave("failed"); return; }
    capture.markSaved(); setSave("idle"); visit("complete");
  }
  const original = page === "moment";
  const { source, start, duration } = playbackSource(page, clip, capture, localUrl);
  const audio = useMomentPlayback(source, start, duration, () => {
    if (original) {
      const next = afterOriginal(parent, feedback, permitted);
      if (next === parent) goBack(); else visit(next);
      return;
    }
    void saveAttempt();
  });
  function reset() { capture.reset(); setSave("idle"); resume("prepare"); }
  function back() {
    if (saving.current) return;
    pending.current++;
    if (recording || capture.attempt && !capture.saved) {
      if (window.confirm(copy.discard)) reset();
      return;
    }
    if (capture.phase === "opening") { reset(); return; }
    if (page === "complete") { onClose(); return; }
    goBack();
  }
  useBackDismiss(onClose, () => { back(); return true; });
  const options = secondaryActions(page, copy, moment, capture, saving.current, feedback, quote, visit, reset, back, onClose);
  const { title, heading } = pageTitle(page, copy, moment, clip, recording);
  function primary(): Action {
    if (original) {
      if (clipFailed || audio.failed) return { title: copy.retry, run: retryClip };
      return { title: !clip ? copy.loading : audio.playing ? copy.pause : copy.play, run: audio.toggle };
    }
    if (page === "feedback") return permitted ? { title: copy.prepare, run: () => visit("prepare") } : { title: copy.backTake, run: onClose };
    if (page === "prepare") return recording ? { title: copy.stop, run: capture.stop }
      : { title: capture.phase === "opening" ? copy.micOpening : copy.record, run: async () => { if (await eligible()) capture.start(); } };
    if (page === "attempt") {
      if (save !== "idle") return { title: save === "failed" ? copy.retry : copy.saving, run: saveAttempt };
      return { title: audio.playing ? copy.pause : copy.playAttempt, run: audio.toggle };
    }
    return page === "complete" ? { title: copy.backTake, run: onClose } : { title: copy.back, run: back };
  }
  const action = primary();
  const disabled = primaryDisabled(page, capture, permitted, !clip && !clipFailed, save, localUrl);
  const note = page === "prepare" && allowed === false ? copy.denied : actionStatus(page, copy, capture, clipFailed, audio, save);
  return <ReviewFrame heading={heading} title={title} back={copy.back} onBack={back} more={copy.more} options={options}>
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pt-4 text-[1.05rem]">
      <MomentContent page={page} copy={copy} clip={clip} quote={quote} feedback={feedback} capture={capture}
        example={moment.example} recording={recording} />
      {source && <><audio key={source} ref={audio.ref} src={source} preload="metadata" />
        <progress className="w-full accent-current" aria-label={original ? copy.originalLabel : copy.attemptLabel}
          value={Math.min(audio.elapsed, duration)} max={duration || 1} />
        <p className="text-sm tabular-nums text-muted-foreground">{clock(audio.elapsed)} / {clock(duration)}</p></>}
      {note && <p role="status">{note}</p>}
    </div>
    <IPhoneInlineButton appearance="filled" type="button" disabled={disabled} onClick={action.run}
      className="mt-3 min-h-14 w-full rounded-full bg-foreground px-5 py-3 text-lg font-semibold text-background disabled:opacity-50">
      {action.title}</IPhoneInlineButton>
  </ReviewFrame>;
}
