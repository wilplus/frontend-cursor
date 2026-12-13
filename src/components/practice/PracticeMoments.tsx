"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Mic } from "lucide-react";
import { ConversationBubble } from "@/components/willab/chats/TakeConversation";
import { chatActionClass } from "@/components/willab/chats/chatAction";
import TypingDots from "@/components/willab/TypingDots";
import { WILLAB_CONTENT_RAIL } from "@/lib/willab/layout";
import { pausePlayback } from "@/lib/media/exclusivePlayback";
import { cn } from "@/lib/utils";
import {
  fetchPracticeMoments, practiseMoment, sendTry, type Instruction, type Phrase,
  type PracticeMoment, type PracticeMoments as Moments,
} from "@/services/api/practice";
import { PracticeRecorder, type Capture } from "./PracticeRecorder";
import { ClipButton, type Active, type Playback } from "./PracticePlayback";
import { OriginalFeedback, PracticeExchange, Script, type Attempt } from "./PracticeFeedback";

export const PRACTICE_COPY = { practice: "Practice", again: "Practice", example: "hear yourself; how good delivery this is:" } as const;

type Thread = { initial: Instruction; attempts: Attempt[] };
type Scope = "whole" | Phrase;
type Failed = { capture: Capture; scope: Scope };
const quiet = "inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground";

export default function PracticeMoments({ takeId }: { takeId: string }) {
  return <Session key={takeId} takeId={takeId} />;
}

function Session({ takeId }: { takeId: string }) {
  const [data, setData] = useState<Moments | null>();
  const [threads, setThreads] = useState<Map<string, Thread>>(() => new Map());
  const [index, setIndex] = useState(-1);
  const [waiting, setWaiting] = useState(false);
  const [earlier, setEarlier] = useState(false);
  const [scope, setScope] = useState<Scope>();
  const [failed, setFailed] = useState<Failed>();
  const [audioError, setAudioError] = useState(false);
  const [active, setActive] = useState<Active | null>(null);
  const position = useCallback((source: string, value: Active | null) => {
    setActive(old => value || old?.source === source ? value : old);
  }, []);
  const request = useRef(0);
  const urls = useRef(new Set<string>());
  const container = useRef<HTMLDivElement>(null);
  const anchor = useRef<{ scroll: HTMLElement; top: number; index: number } | null>(null);
  const moment = data?.moments[index];
  const thread = moment && threads.get(moment.id);
  const load = useCallback(async () => {
    const id = ++request.current;
    const found = await fetchPracticeMoments(takeId).catch(() => null);
    if (id !== request.current) return;
    setData(found);
    setAudioError(!found?.playbackUrl);
  }, [takeId]);
  useEffect(() => {
    const recordings = urls.current;
    const pending = request;
    void load();
    return () => {
      pending.current++;
      recordings.forEach(url => URL.revokeObjectURL(url));
      recordings.clear();
    };
  }, [load]);

  function update(key: string, next: Thread) {
    setThreads(old => new Map(old).set(key, next));
  }

  // The reviewer can exclude a passage while the speaker has the list open.
  // Keep normal listening immediate. Only a comparison needs a fresh match.
  function beforePlay(clip: PracticeMoment, source: string) {
    const id = ++request.current;
    if (source === clip.id) return;
    pausePlayback();
    return fetchPracticeMoments(takeId).catch(() => null).then(found => {
      if (id !== request.current) return false;
      if (!found) { setAudioError(true); return false; }
      const current = found.moments.find(item => item.id === clip.id && !item.listenOnly)?.example;
      if (current && current.startMs === clip.startMs && current.endMs === clip.endMs) return true;
      setData(found);
      setAudioError(!found.playbackUrl);
      return false;
    });
  }

  function matches(item: PracticeMoment, initial: Instruction) {
    if (item.listenOnly || !!item.fragmentOnly !== !!initial.fragmentOnly) return false;
    if (!item.fragmentOnly) return true;
    return !!initial.fragments?.length && initial.fragments.length === item.eligibleParts?.length &&
      initial.fragments.every(p => item.eligibleParts?.some(current => current.id === p.id &&
        current.startMs === p.startMs && current.endMs === p.endMs));
  }

  async function noLongerAvailable(id: number, key: string) {
    const found = await fetchPracticeMoments(takeId).catch(() => null);
    if (id !== request.current) return true;
    const current = found?.moments.find(item => item.id === key);
    const cached = threads.get(key);
    if (current && !current.listenOnly && (!cached || matches(current, cached.initial))) return false;
    pausePlayback();
    setWaiting(false);
    setScope(undefined);
    setFailed(undefined);
    setIndex(-1);
    if (found && cached && current && !current.listenOnly) {
      // The list now has a different set of safe phrases. Request fresh instructions on reentry.
      setThreads(old => { const updated = new Map(old); updated.delete(key); return updated; });
    }
    setData(found);
    setAudioError(!found?.playbackUrl);
    return true;
  }

  async function choose(next: number) {
    const selected = data?.moments[next];
    const id = ++request.current;
    pausePlayback();
    setActive(null);
    setFailed(undefined);
    setEarlier(false);
    setWaiting(false);
    if (!selected) {
      setIndex(-1);
      const back = anchor.current;
      requestAnimationFrame(() => {
        if (!container.current) return;
        if (back) back.scroll.scrollTop = back.top;
        container.current.querySelector<HTMLButtonElement>(`[data-pick="${back?.index ?? index}"]`)?.focus({ preventScroll: true });
      });
      return;
    }
    const scroll = container.current?.closest<HTMLElement>("[data-project-scroll]");
    if (index === -1 && scroll) anchor.current = { scroll, top: scroll.scrollTop, index: next };
    setIndex(next);
    requestAnimationFrame(() => {
      container.current?.querySelector<HTMLButtonElement>("[data-back]")?.focus({ preventScroll: true });
      container.current?.scrollIntoView?.({ block: "start" });
    });
    setWaiting(true);
    if (threads.has(selected.id)) {
      if (!await noLongerAvailable(id, selected.id)) setWaiting(false);
      return;
    }
    const reply = await practiseMoment(takeId, selected.id).catch(() => null);
    if (id !== request.current || (!reply && await noLongerAvailable(id, selected.id))) return;
    if (reply) {
      if (!matches(selected, reply)) {
        const fresh = await fetchPracticeMoments(takeId).catch(() => null);
        if (id !== request.current) return;
        setIndex(-1);
        setData(fresh);
        setAudioError(!fresh?.playbackUrl);
        setWaiting(false);
        return;
      }
      const valid = reply.fragments?.every(p => p.startMs >= selected.startMs && p.endMs <= selected.endMs);
      if (valid !== false) update(selected.id, { initial: reply, attempts: [] });
    }
    setWaiting(false);
  }

  async function begin(target: Scope) {
    if (waiting || !moment || !thread || (target === "whole" && thread.initial.fragmentOnly)) return;
    pausePlayback();
    const id = ++request.current;
    setWaiting(true);
    if (await noLongerAvailable(id, moment.id)) return;
    setWaiting(false);
    setScope(target);
  }

  async function submit(capture: Capture, target: Scope) {
    if (!thread || !moment) return;
    const fragment = target === "whole" ? undefined : target.id;
    const turn = thread.attempts.at(-1)?.turn ?? thread.initial.turn;
    const id = ++request.current;
    setScope(undefined);
    setWaiting(true);
    setFailed(undefined);
    if (await noLongerAvailable(id, moment.id)) return;
    const reply = await sendTry(takeId, moment.id, capture.blob, capture.durationMs, turn, fragment).catch(() => null);
    if (id !== request.current || (!reply && await noLongerAvailable(id, moment.id))) return;
    setWaiting(false);
    if (!reply) { setFailed({ capture, scope: target }); return; }
    const url = URL.createObjectURL(capture.blob);
    urls.current.add(url);
    const attempt = { ...reply, fragment, url, durationMs: capture.durationMs };
    update(moment.id, { ...thread, attempts: [...thread.attempts, attempt] });
    setEarlier(false);
    requestAnimationFrame(() => container.current?.querySelector("[data-latest]")?.scrollIntoView?.({ block: "nearest" }));
  }

  async function retryAudio() {
    const found = await fetchPracticeMoments(takeId).catch(() => null);
    if (!found?.playbackUrl) return;
    setData(old => old && { ...old, playbackUrl: found.playbackUrl });
    setAudioError(false);
  }

  if (data === undefined) return <TypingDots />;
  if (!data) return <button type="button" className={chatActionClass} onClick={() => void load()}>Retry</button>;
  if (!data.moments.length) return null;
  const playback: Playback = { url: audioError ? null : data.playbackUrl, failed: () => setAudioError(true), position };
  const next = data.moments.findIndex((item, at) => at > index && !item.listenOnly);
  const previous = thread?.attempts.length;
  const practiced = (item: PracticeMoment) => threads.get(item.id)?.attempts.some(attempt => !attempt.fragment);
  return <div ref={container} data-practice-moments="" className="min-w-0 space-y-3">
    {!moment ? <ConversationBubble className="max-w-[96%]">
      <MomentList items={data.moments} practiced={practiced} playback={{ ...playback, beforePlay, position: undefined }} choose={choose} />
    </ConversationBubble> : <>
      {!scope ? <div className={cn(WILLAB_CONTENT_RAIL, "flex flex-wrap justify-between")}>
        <button type="button" data-back="" className={quiet} disabled={waiting && !!thread}
          onClick={() => void choose(-1)}><ChevronLeft className="size-4" aria-hidden />All moments</button>
        {previous ? <button type="button" className={quiet} aria-expanded={earlier}
          onClick={() => { pausePlayback(); setActive(null); setEarlier(!earlier); }}>
          Earlier messages<ChevronDown className={cn("size-4", earlier && "rotate-180")} aria-hidden />
        </button> : null}
      </div> : null}
      {thread ? <MomentThread key={moment.id} moment={moment} thread={thread} earlier={earlier} active={active}
        playback={playback} scope={scope} changeScope={setScope} waiting={waiting} failed={failed}
        begin={begin} submit={submit} dismiss={() => setFailed(undefined)} /> : waiting ? <TypingDots /> :
        <button type="button" className={chatActionClass} onClick={() => void choose(index)}>Retry</button>}
      {!scope && !(thread && waiting) ? <div className={WILLAB_CONTENT_RAIL}>
        <button type="button" className={cn(quiet, thread && "ml-16")} onClick={() => void choose(next)}>
          {next < 0 ? "All moments" : "Next moment"}<ChevronRight className="size-4" aria-hidden />
        </button>
      </div> : null}
    </>}
    {audioError && !scope ? <div role="status" className={cn(WILLAB_CONTENT_RAIL, "text-sm")}>
      Audio unavailable. <button type="button" className="min-h-11 underline" onClick={() => void retryAudio()}>Retry</button>
    </div> : null}
  </div>;
}

function MomentList({ items, practiced, playback, choose }: {
  items: PracticeMoment[]; practiced: (item: PracticeMoment) => boolean | undefined;
  playback: Playback; choose: (index: number) => void;
}) {
  const available = items.filter(item => !item.listenOnly);
  return <>
    {available.length ? <p>{available.every(practiced) ? "You’ve practiced every moment. Which one would you like to revisit?"
      : "Which moment would you like to practice?"}</p> : null}
    <ul className="divide-y divide-border">
      {items.map((item, at) => <li key={item.id} className="py-3">
        <div className="flex items-center gap-2">
          <ClipButton playback={playback} clip={item} source={item.id} label={item.words || "moment"} />
          <div className="min-w-0 flex-1">
            <span className="line-clamp-3 sm:line-clamp-none">{item.words}</span>
            {practiced(item) ? <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Check className="size-3.5" aria-hidden />Practiced</span> : null}
          </div>
          {!item.listenOnly ? <button type="button" data-pick={at} className={chatActionClass}
            onClick={() => choose(at)}>Practice</button> : null}
        </div>
        {playback.url && item.example && <div className="ml-4 mt-1 border-l border-border pl-3">
          <ClipButton playback={playback} clip={{ id: item.id, ...item.example }} source={"example-" + item.id}
            label={PRACTICE_COPY.example}>
            <span className="text-left text-sm font-medium">{PRACTICE_COPY.example}</span>
          </ClipButton>
          <p className="ml-6 text-sm text-muted-foreground">{item.example.words}</p>
        </div>}
      </li>)}
    </ul>
  </>;
}

function MomentThread({ moment, thread, earlier, active, playback, scope, changeScope, failed, waiting, begin, submit, dismiss }: {
  moment: PracticeMoment; thread: Thread; earlier: boolean; active: Active | null; playback: Playback;
  scope?: Scope; changeScope: (scope?: Scope) => void; failed?: Failed; waiting: boolean;
  begin: (target: Scope) => void; submit: (capture: Capture, target: Scope) => void; dismiss: () => void;
}) {
  const { initial, attempts } = thread;
  const latest = attempts.at(-1);
  const full = [...attempts].reverse().find(a => !a.fragment && a.heard.trim());
  const clip = scope && scope !== "whole" ? scope : undefined;
  const prompt = useRef<HTMLDivElement>(null);
  const initialProps = { moment, instruction: initial, active };
  useEffect(() => {
    if (scope) prompt.current?.scrollIntoView?.({ block: "nearest" });
  }, [scope]);
  return <>
    <fieldset disabled={!!(scope || waiting || failed)} className="min-w-0 space-y-3">
      {!latest || earlier || initial.fragmentOnly ? <>
        <OriginalFeedback {...initialProps} playback={playback} practice={begin} />
        {earlier && attempts.slice(0, -1).map(a => <PracticeExchange key={a.turn} attempt={a} />)}
      </> : null}
      {latest ? <div key={latest.turn} data-latest="" aria-live="polite"><PracticeExchange attempt={latest} /></div> : null}
    </fieldset>
    {waiting ? <TypingDots /> : failed ? <div role="alert" className={cn(WILLAB_CONTENT_RAIL, "space-x-3")}>
      <button type="button" className={chatActionClass} onClick={() => submit(failed.capture, failed.scope)}>Retry</button>
      <button type="button" className={quiet} onClick={dismiss}>Discard</button>
    </div> : initial.fragmentOnly && !scope ? null : <ConversationBubble className="max-w-[96%] sm:max-w-[min(96%,600px)]">
      <div ref={prompt} className="space-y-3">
        <div className="flex items-start gap-2">
          {!scope ? <ClipButton playback={full ? { ...playback, url: full.url, position: undefined } : playback}
            clip={full ? { ...moment, startMs: 0, endMs: full.durationMs } : moment}
            source={full ? "retry" : "prompt"} label={full ? "latest practice" : "full moment"} /> : null}
          <div className={cn("min-w-0 pt-2", scope && "text-lg")}>
            {clip ? clip.words : <Script {...initialProps} latest={full} prompt />}
          </div>
        </div>
        {scope ? <PracticeRecorder discard={() => changeScope()} send={capture => submit(capture, scope)} /> :
          <button type="button" onClick={() => begin("whole")}
            className="ml-[52px] inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background focus-visible:ring-2 focus-visible:ring-ring">
            <Mic className="size-4" aria-hidden />Practice
          </button>}
      </div>
    </ConversationBubble>}
  </>;
}
