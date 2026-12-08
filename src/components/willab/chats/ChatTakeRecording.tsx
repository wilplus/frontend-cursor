"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { fetchSessionReadout, type SessionReadout } from "@/services/api/sessionReadout";
import { takeTranscriptText } from "@/services/api/takeTranscript";
import { fetchCoachMoment, type CoachMomentReference } from "@/services/api/coachMoment";
import type { TrainingTake } from "@/services/api/trainings";
import { scrollWithinProject } from "../walk/InlineWalkHost";
import WalkPlayer from "../walk/WalkPlayer";
import { clipTimeRange } from "./ClipReplyContext";
import { ConversationBubble } from "./TakeConversation";

export type ChatPracticeMoment = {
  reference: CoachMomentReference;
  clip: NonNullable<Awaited<ReturnType<typeof fetchCoachMoment>>>;
  quote?: string;
};

type LoadReadout = (sessionId: string, refresh?: boolean) => Promise<SessionReadout | null>;
const ChatTakeReadouts = createContext<LoadReadout>(fetchSessionReadout);

/** One authorized read per visible Take. The bubble and its cited replies share it while this chat is open. */
function readoutIsProcessing(session: SessionReadout | null) {
  return session?.state === "processing";
}

function createChatTakeReadouts(): LoadReadout {
  const reads = new Map<string, ReturnType<LoadReadout>>();
  return (sessionId, refresh = false) => {
    const previous = reads.get(sessionId);
    if (previous && !refresh) return previous;
    const request = fetchSessionReadout(sessionId).catch(() => null).then((session) => {
      if ((!session || readoutIsProcessing(session)) && reads.get(sessionId) === request) reads.delete(sessionId);
      return session;
    });
    reads.set(sessionId, request);
    return request;
  };
}

export function ChatTakeReadoutProvider({ children }: { children: ReactNode }) {
  const [load] = useState(createChatTakeReadouts);
  return <ChatTakeReadouts.Provider value={load}>{children}</ChatTakeReadouts.Provider>;
}

function readoutMomentQuote(session: SessionReadout | null | undefined, snippetId: string) {
  return session?.readout.snippets.find((snippet) => snippet.id === snippetId)?.transcript.trim();
}

export function useInChatMomentQuote(reference: CoachMomentReference) {
  const load = useContext(ChatTakeReadouts);
  const { take_session_id: take, snippet_id: snippet } = reference;
  const [quoted, setQuoted] = useState<{ take: string; snippet: string; quote?: string }>();
  useEffect(() => {
    let current = true;
    void load(take).then((session) => {
      if (current) setQuoted({ take, snippet, quote: readoutMomentQuote(session, snippet) });
    }).catch(() => undefined);
    return () => { current = false; };
  }, [load, take, snippet]);
  return quoted?.take === take && quoted.snippet === snippet ? quoted.quote : undefined;
}

function useRecordingReadout(sessionId: string, requested: boolean, bubble: RefObject<HTMLDivElement | null>) {
  const load = useContext(ChatTakeReadouts);
  const [seen, setSeen] = useState(false);
  const [result, setResult] = useState<{ session: SessionReadout | null }>();
  const [retry, setRetry] = useState(0);
  const reload = useCallback(() => setRetry((previous) => previous + 1), []);

  useEffect(() => {
    const node = bubble.current;
    if (seen || !node) return;
    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
    }, { root: node.closest("[data-project-scroll]"), rootMargin: "180px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [bubble, seen]);

  const enabled = requested || seen;
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    let timer: number | undefined;
    async function read(refresh: boolean) {
      const session = await load(sessionId, refresh).catch(() => null);
      if (!current) return;
      if (readoutIsProcessing(session)) {
        timer = window.setTimeout(() => void read(false), 2_000);
      } else {
        setResult({ session });
      }
    }
    void read(retry > 0);
    return () => { current = false; window.clearTimeout(timer); };
  }, [sessionId, enabled, retry, load]);

  return { result, reload };
}

const PREVIEW_LENGTH = 240;

function findQuote(transcript: string, quote: string) {
  const words = quote.split(/\s+/).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const matches = Array.from(transcript.matchAll(new RegExp(words.join("\\s+"), "giu")));
  const match = matches[0];
  if (matches.length !== 1 || match.index === undefined) return null;
  return {
    before: transcript.slice(0, match.index),
    line: match[0],
    after: transcript.slice(match.index + match[0].length),
  };
}

function TranscriptPreview({ transcript, quote, match, expanded }: {
  transcript: string; quote?: string; match: ReturnType<typeof findQuote>; expanded: boolean;
}) {
  if (!quote) return expanded || transcript.length <= PREVIEW_LENGTH
    ? transcript : transcript.slice(0, PREVIEW_LENGTH).replace(/\s+\S*$/, "") + "…";

  const mark = <mark data-practiced-line className="rounded-sm bg-[#f8dfbb] text-inherit dark:bg-amber-900/60">{match?.line ?? quote}</mark>;
  if (!match) return <>{mark}{expanded && transcript ? "\n\n" + transcript : ""}</>;
  return <>
    {expanded || match.before.length <= 72 ? match.before : "… " + match.before.slice(-72).replace(/^\S*\s*/, "")}
    {mark}
    {expanded || match.after.length <= 72 ? match.after : match.after.slice(0, 72).replace(/\s+\S*$/, "") + " …"}
  </>;
}

export default function ChatTakeRecording({ take, moment }: {
  take: TrainingTake;
  moment: ChatPracticeMoment | null;
}) {
  const pl = useUiLocale() === "pl";
  const bubble = useRef<HTMLDivElement>(null);
  const { result, reload } = useRecordingReadout(take.sessionId, Boolean(moment), bubble);
  const [expandedFor, setExpandedFor] = useState<ChatPracticeMoment | null | false>(false);
  const expanded = expandedFor === moment;
  const readout = result?.session?.readout;
  const transcript = readout ? takeTranscriptText(readout) : "";
  const quote = moment ? moment.quote ?? readoutMomentQuote(result?.session, moment.reference.snippet_id) : undefined;
  const match = quote ? findQuote(transcript, quote) : null;
  const canExpand = match ? match.before.length > 72 || match.after.length > 72
    : quote ? Boolean(transcript && quote !== transcript) : transcript.length > PREVIEW_LENGTH;

  useLayoutEffect(() => {
    if (!moment) return;
    scrollWithinProject(bubble.current);
    const player = bubble.current?.querySelector<HTMLButtonElement>("[data-walk-player] button:not(:disabled)");
    (player ?? bubble.current)?.focus({ preventScroll: true });
  }, [moment]);

  const label = `Take ${take.takeIndex}`;
  return <ConversationBubble speaker className="w-fit">
    <div ref={bubble} data-project-recording={take.sessionId} tabIndex={-1} className="min-w-0 space-y-2 outline-none">
      <p className="font-semibold">{pl ? "Twoje nagranie" : "Your recording"} · {label}</p>
      {moment ? <p className="text-xs text-muted-foreground" data-practiced-range>
        {clipTimeRange(moment.clip.startOffsetMs, moment.clip.durationMs)}
      </p> : null}
      {transcript || quote ? <p data-take-transcript className="whitespace-pre-wrap break-words">
        <TranscriptPreview transcript={transcript} quote={quote} match={match} expanded={expanded} />
      </p> : null}
      {canExpand ? <button type="button" aria-expanded={expanded} onClick={() => setExpandedFor(expanded ? false : moment)}
        className="min-h-8 text-left text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground">
        {expanded ? (pl ? "Zwiń transkrypcję" : "Show less") : (pl ? "Cała transkrypcja" : "Read full transcript")}
      </button> : null}
      <TakeRecordingAudio key={moment?.reference.snippet_id ?? take.sessionId} take={take}
        moment={moment} recording={readout?.parentAudioRef ?? null} finishedLoading={Boolean(result)} reload={reload} />
    </div>
  </ConversationBubble>;
}

function TakeRecordingAudio({ take, moment, recording, finishedLoading, reload }: {
  take: TrainingTake; moment: ChatPracticeMoment | null; recording: string | null;
  finishedLoading: boolean; reload: () => void;
}) {
  const pl = useUiLocale() === "pl";
  const [retriedClip, setRetriedClip] = useState<{ moment: ChatPracticeMoment; clip: ChatPracticeMoment["clip"] }>();
  const [failedAudio, setFailedAudio] = useState<string>();
  const [playerAttempt, setPlayerAttempt] = useState(0);
  const clip = retriedClip?.moment === moment ? retriedClip.clip : moment?.clip;
  const source = clip?.src ?? recording;
  async function retryPlayback() {
    if (moment) {
      const nextClip = await fetchCoachMoment(moment.reference).catch(() => null);
      if (nextClip) setRetriedClip({ moment, clip: nextClip });
    } else {
      reload();
    }
    setFailedAudio(undefined);
    setPlayerAttempt((attempt) => attempt + 1);
  }

  return source ? <div className="min-w-[min(14rem,100%)]">
    <WalkPlayer key={playerAttempt}
      look="bare" seed={take.sessionId} label={`Take ${take.takeIndex}`} src={source}
      startOffsetMs={clip?.startOffsetMs} durationMs={clip?.durationMs}
      onError={() => setFailedAudio(source)} onPlayError={() => setFailedAudio(source)} />
    {failedAudio === source ? <button type="button" onClick={() => void retryPlayback()}
      className="min-h-8 text-sm underline underline-offset-2">
      {pl ? "Ponów odtwarzanie nagrania" : "Retry recording playback"}
    </button> : null}
  </div> : finishedLoading ? (
    <button type="button" className="min-h-8 text-sm underline underline-offset-2" onClick={reload}>
      {pl ? "Wczytaj nagranie ponownie" : "Load recording again"}
    </button>
  ) : <p role="status" className="text-xs text-muted-foreground">{pl ? "Wczytuję nagranie…" : "Loading recording…"}</p>;
}
