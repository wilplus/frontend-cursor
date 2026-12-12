"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Play, Square } from "lucide-react";
import { ConversationBubble } from "@/components/willab/chats/TakeConversation";
import { chatActionClass } from "@/components/willab/chats/chatAction";
import TypingDots from "@/components/willab/TypingDots";
import {
  TRY_MAX_MS, fetchPracticeMoments, practiseMoment, sendTry,
  type PracticeMoment, type PracticeMoments as Moments,
} from "@/services/api/practice";

/* -------------------------------------------------------------------------- */
/*  PracticeMoments — the limited chat after a Take (backend N790, N793).     */
/*                                                                            */
/*  The moments come as rows, shakiest first: play, the words, "Practice".    */
/*  Practice turns the row into the speaker's bubble and Will answers with    */
/*  the writer's line. "Try this line again" records at most 30 seconds; the  */
/*  try is the speaker's bubble with its playback and words, and Will answers */
/*  with Praise or the next line. No limit, no count, no score, no number     */
/*  (Never rule 1). Only the approved words are on screen (N790 item 7).      */
/* -------------------------------------------------------------------------- */

export const PRACTICE_COPY = { practice: "Practice", again: "Try this line again", example: "hear yourself; how good delivery this is:" } as const;

type Turn =
  | { kind: "chosen"; moment: PracticeMoment }
  | { kind: "will"; turn?: string; momentId: string; line: string }
  | { kind: "try"; momentId: string; url: string; heard: string };

export default function PracticeMoments({ takeId }: { takeId: string }) {
  const [data, setData] = useState<Moments | null>();
  const [turns, setTurns] = useState<Turn[]>([]);
  const playing = useRef<HTMLAudioElement | null>(null);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    let live = true;
    void fetchPracticeMoments(takeId).then((found) => { if (live) setData(found); });
    return () => { live = false; };
  }, [takeId]);

  const practise = useCallback(async (moment: PracticeMoment) => {
    playing.current?.pause();
    setTurns((all) => [...all, { kind: "chosen", moment }]);
    setWaiting(true);
    const reply = await practiseMoment(takeId, moment.id);
    setWaiting(false);
    if (reply) setTurns((all) => [...all, { kind: "will", momentId: moment.id, ...reply }]);
  }, [takeId]);

  const tried = useCallback(async (momentId: string, audio: Blob, ms: number, turn?: string) => {
    const url = URL.createObjectURL(audio);
    const at = turns.length;
    setTurns((all) => [...all, { kind: "try", momentId, url, heard: "" }]);
    setWaiting(true);
    const reply = await sendTry(takeId, momentId, audio, ms, turn);
    setWaiting(false);
    if (!reply) return;
    setTurns((all) => [
      ...all.map((turn, index) => (index === at && turn.kind === "try" ? { ...turn, heard: reply.heard } : turn)),
      { kind: "will", momentId, turn: reply.turn, line: reply.line },
    ]);
  }, [takeId, turns.length]);

  if (data === undefined) return <TypingDots />;
  if (!data || !data.moments.length) return null;
  const lastWill = [...turns].reverse().find((turn) => turn.kind === "will");

  return (
    <div className="space-y-3" data-practice-moments="">
      <ConversationBubble>
        <ul className="space-y-2">
          {data.moments.map((moment) => (
            <li key={moment.id}>
              <div className="flex items-center gap-2">
              <ClipButton playing={playing} url={data.playbackUrl} startMs={moment.startMs} endMs={moment.endMs} />
              <span className="min-w-0 flex-1">{moment.words}</span>
              {!moment.listenOnly && <button type="button" className={chatActionClass} disabled={waiting}
                onClick={() => void practise(moment)}>{PRACTICE_COPY.practice}</button>}
              </div>
              {data.playbackUrl && moment.example && <div className="ml-4 mt-1 border-l border-border pl-3">
                <ClipButton playing={playing} url={data.playbackUrl} startMs={moment.example.startMs}
                  endMs={moment.example.endMs} label={PRACTICE_COPY.example} />
                <p className="ml-6 text-sm text-muted-foreground">{moment.example.words}</p>
              </div>}
            </li>
          ))}
        </ul>
      </ConversationBubble>
      {turns.map((turn, index) => {
        if (turn.kind === "chosen") {
          return <ConversationBubble key={index} speaker>
            <div className="flex items-center gap-2">
              <ClipButton playing={playing} url={data.playbackUrl} startMs={turn.moment.startMs} endMs={turn.moment.endMs} />
              <span>{turn.moment.words}</span>
            </div>
          </ConversationBubble>;
        }
        if (turn.kind === "try") {
          return <ConversationBubble key={index} speaker>
            <audio controls src={turn.url} className="max-w-full" />
            {turn.heard ? <p>{turn.heard}</p> : null}
          </ConversationBubble>;
        }
        return <div key={index} className="space-y-2">
          <ConversationBubble>{turn.line}</ConversationBubble>
          {turn === lastWill && !waiting
            ? <TryRecorder beforeStart={() => playing.current?.pause()} onDone={(audio, ms) => void tried(turn.momentId, audio, ms, turn.turn)} />
            : null}
        </div>;
      })}
      {waiting ? <TypingDots /> : null}
    </div>
  );
}

/** Plays one moment of the Take, from its start to its end. */
function ClipButton({ url, startMs, endMs, playing, label }: {
  url: string | null; startMs: number; endMs: number;
  playing: { current: HTMLAudioElement | null }; label?: string;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => {
    window.clearTimeout(timer.current);
    const element = audio.current;
    if (element) {
      element.onplaying = element.ontimeupdate = null;
      element.pause();
      audio.current = null;
    }
  }, [url, startMs, endMs]);
  if (!url) return null;
  const play = () => {
    window.clearTimeout(timer.current);
    const element = audio.current ?? new Audio(url);
    if (playing.current && playing.current !== element) playing.current.pause();
    playing.current = element;
    audio.current = element;
    element.currentTime = startMs / 1000;
    // A confirmed fragment can be shorter than the interval between
    // timeupdate events. Recheck the media clock in case playback stalled.
    const checkEnd = () => {
      window.clearTimeout(timer.current);
      const left = endMs - element.currentTime * 1000;
      if (left <= 0) element.pause();
      else if (!element.paused) timer.current = window.setTimeout(checkEnd, Math.max(10, left));
    };
    element.onplaying = element.ontimeupdate = checkEnd;
    void element.play().catch(() => undefined);
  };
  return <button type="button" aria-label={label || "Play"} onClick={play}
    className={label ? "inline-flex min-h-10 items-center gap-2 text-left text-sm font-medium"
      : "inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border"}>
    <Play className="size-4 shrink-0" />{label}
  </button>;
}

/** "Try this line again": records until stopped, and stops by itself at 30 seconds. */
function TryRecorder({ beforeStart, onDone }: { beforeStart: () => void; onDone: (audio: Blob, ms: number) => void }) {
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  useEffect(() => stop, [stop]);

  const start = async () => {
    beforeStart();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return;
    }
    const chunks: Blob[] = [];
    const media = new MediaRecorder(stream);
    const began = Date.now();
    media.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    media.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      setRecording(false);
      const ms = Math.min(TRY_MAX_MS, Date.now() - began);
      if (chunks.length) onDone(new Blob(chunks, { type: media.mimeType || "audio/webm" }), ms);
    };
    recorder.current = media;
    media.start();
    setRecording(true);
    timer.current = setTimeout(stop, TRY_MAX_MS);
  };

  return recording
    ? <button type="button" aria-label="Stop" onClick={stop} className={chatActionClass}>
      <Square className="size-4" />
    </button>
    : <button type="button" onClick={() => void start()} className={chatActionClass}>
      <Mic className="size-4" />{PRACTICE_COPY.again}
    </button>;
}
