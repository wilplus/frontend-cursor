"use client";

import { recoveryText } from "./processingCopy";

import { useUiLocale } from "@/components/ui/UiLocaleProvider";

import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { WILLAB_CONTENT_RAIL } from "@/lib/willab/layout";
import { readProcessingTake, type ProcessingTake } from "@/lib/willab/processingTake";
import { LetterCircle } from "./chats/ChatList";
import { PersonalChatHeader, TopBar } from "./chats/TopBar";
import { TypingGlyph } from "./TypingDots";
import ProcessingResumeOverlay from "./ProcessingResumeOverlay";
import { PROJECT_SPEAKER_BUBBLE } from "./walk/InlineWalkHost";
import WalkPlayer from "./walk/WalkPlayer";
import type { PendingProjectTake } from "./usePendingProjectTakes";

export function RecordingProcessingBubble({ onOpen }: { onOpen: () => void }) {
  const locale = useUiLocale();
  return <button type="button" data-processing-bubble onClick={onOpen}
    aria-haspopup="dialog"
    className="mr-auto flex min-h-11 max-w-[88%] items-center gap-2.5 rounded-[16px] bg-muted px-3 py-2 text-left text-[15px] leading-[1.45] text-foreground hover:bg-accent">
    <TypingGlyph />
    <span>{recoveryText(locale, "Processing your recording")}</span>
    <ChevronRight size={16} className="shrink-0 text-muted-foreground" aria-hidden />
  </button>;
}

export function PendingRecordingBubbles({ take, onOpen, onRetry, retrying }: {
  take: PendingProjectTake;
  onOpen: () => void;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  const locale = useUiLocale();
  const [audio, setAudio] = useState<string | null>(null);
  useEffect(() => {
    if (!take.audio || typeof URL.createObjectURL !== "function") return;
    const url = URL.createObjectURL(take.audio);
    setAudio(url);
    return () => URL.revokeObjectURL(url);
  }, [take.audio]);

  return <>
    <div data-pending-project-recording={take.key}
      className={PROJECT_SPEAKER_BUBBLE + " ml-auto w-fit max-w-[86%] rounded-[18px] px-4 py-3"}>
      <p className="text-[15px] font-semibold">{recoveryText(locale, "Your recording · Take")} {take.takeIndex}</p>
      {audio ? <div className="mt-2 w-60 max-w-full">
        <WalkPlayer look="bare" seed={take.key} src={audio} label={recoveryText(locale, "Your recording")} />
      </div> : null}
    </div>
    {take.error ? <div className="mr-auto max-w-[88%] rounded-[16px] bg-muted px-3 py-2 text-sm">
      <p role="alert">{recoveryText(locale, take.error)}</p>
      {onRetry ? <button type="button" onClick={onRetry} disabled={retrying}
        className="mt-1 underline underline-offset-2">{recoveryText(locale, retrying ? "Saving…" : "Try saving again")}</button> : null}
    </div> : <RecordingProcessingBubble onOpen={onOpen} />}
  </>;
}

export function PendingProjectChat({ take, onOpen }: { take?: PendingProjectTake; onOpen: (take: PendingProjectTake) => void }) {
  if (!take) return null;
  return <div data-pending-project-chat className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
    {take.chatId ? <PersonalChatHeader id={take.chatId} title={take.topic} />
      : <TopBar circle={<LetterCircle id={take.key} name={take.topic} size={36} />} title={take.topic} />}
    <div className="flex flex-1 flex-col justify-end overflow-y-auto px-4 py-4">
      <div className={WILLAB_CONTENT_RAIL + " flex flex-col gap-2"}>
        <PendingRecordingBubbles take={take} onOpen={() => onOpen(take)} />
      </div>
    </div>
  </div>;
}

/** The same processing screen follows the job when it moves into the chat. */
export function PendingProjectWait({ take, onClose }: { take: PendingProjectTake; onClose: () => void }) {
  const [marker, setMarker] = useState<ProcessingTake | null>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const { sessionId } = take;
    if (!sessionId) return;
    const sync = () => {
      const job = readProcessingTake(take.ownerId);
      if (job?.sessionId !== sessionId) return;
      if (job.status !== "processing") close.current();
      else setMarker(job);
    };
    sync();
    const timer = window.setInterval(sync, 500);
    return () => window.clearInterval(timer);
  }, [take.ownerId, take.sessionId]);

  return <ProcessingResumeOverlay progress={marker?.progress ?? null} phase={marker?.phase}
    cycleStartedAt={take.startedAt} phaseStartedAt={marker?.phaseStartedAt} onClose={onClose} />;
}
