"use client";

import { useState } from "react";
import type { ComposerMic, ComposerRecording } from "../chats/ChatComposer";
import { useVoiceNote } from "@/components/willab/useVoiceNote";
import { isoDay, PLAN_COPY } from "@/lib/willab/planCopy";
import { MonthGrid } from "./MonthGrid";

export function DatePickSheet({ onPick, onClose }: { onPick: (day: string) => void; onClose: () => void }) {
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={PLAN_COPY.pickDate}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/30" />
      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-md rounded-t-[22px] bg-white dark:bg-card px-[18px] pb-[26px] pt-2.5">
        <div className="mx-auto mb-3 h-1 w-[38px] rounded bg-[#D9D9D9] dark:bg-white/15" />
        <MonthGrid
          large
          month={month}
          enabled={(day) => day > start}
          picked={null}
          onPick={(day) => onPick(isoDay(day))}
          onMonth={(s) => setMonth(new Date(month.getFullYear(), month.getMonth() + s, 1))}
        />
      </div>
    </div>
  );
}

/** Record a guided answer and send it through that question's existing path. */
export function usePlanVoice({
  open,
  onAnswer,
}: {
  open: boolean;
  onAnswer: (audio: Blob, durationMs: number) => Promise<void>;
}) {
  const note = useVoiceNote({ maxSeconds: 300, onDone: ({ audio, durationMs }) => onAnswer(audio, durationMs) });
  const recording: ComposerRecording | undefined = note.phase === "recording" ? {
    elapsedMs: note.elapsedMs,
    discard: note.cancel,
    stop: note.send,
    attrs: { "data-plan-voice-recording": "" },
  } : undefined;
  return {
    waiting: open && note.phase === "idle" ? { onTap: () => void note.start() } : null,
    recording,
  };
}

export function willComposerMic({
  hear, next, held, onRecord, onFirst,
}: {
  hear: { onTap: () => void } | null;
  next: { arcId: string; takeIndex: number } | null;
  held: boolean;
  onRecord: (arcId: string, takeIndex: number) => void;
  onFirst: () => void;
}): ComposerMic {
  if (hear) return { label: PLAN_COPY.recordAnswer, start: hear.onTap, attrs: { "data-will-hear": "" } };
  if (next) return {
    label: PLAN_COPY.recordTake(next.takeIndex + 1),
    start: () => onRecord(next.arcId, next.takeIndex),
    disabled: held,
    attrs: { "data-record-next": "" },
  };
  return { label: PLAN_COPY.startFirst, start: onFirst, disabled: held, attrs: { "data-start-first": "" } };
}
