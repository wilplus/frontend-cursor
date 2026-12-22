"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MicButton } from "@/components/voice/parts";
import { useRecorder } from "@/components/voice/useRecorder";
import { sendTake, type StudentView } from "@/services/api/practice";
import { needsAgreement, useAgreement } from "./useAgreement";
import { BlackButton, QuietButton, Small, Sound } from "./ui";
import { STUDENT } from "./words";

/** Three minutes at this rate is about 2 MB, which always fits one request. */
const BITS = 96_000;
export const MAX_SECONDS = 180;

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Record, hear it, send it or record again. A take that did not send stays
 *  here, so nothing said is lost. */
export function useTakeRecorder({ coach, promptId, idle, onSent }: {
  coach: string;
  promptId: string | null;
  idle: string;
  onSent: (view: StudentView) => void;
}) {
  const mic = useRecorder(BITS);
  const agreement = useAgreement();
  const [seconds, setSeconds] = useState(0);
  const [take, setTake] = useState<Blob | null>(null);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const stopping = useRef(false);
  const url = useMemo(() => (take ? URL.createObjectURL(take) : null), [take]);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  async function stop() {
    if (stopping.current) return;
    stopping.current = true;
    const audio = await mic.stop();
    stopping.current = false;
    if (audio) setTake(audio);
  }
  const stopNow = useRef(stop);
  stopNow.current = stop;

  useEffect(() => {
    if (!mic.recording) return;
    const started = Date.now();
    setSeconds(0);
    const timer = setInterval(() => {
      const passed = Math.floor((Date.now() - started) / 1000);
      setSeconds(passed);
      if (passed >= MAX_SECONDS) void stopNow.current();
    }, 250);
    return () => clearInterval(timer);
  }, [mic.recording]);

  async function press() {
    if (mic.recording) {
      await stop();
      return;
    }
    setNote(null);
    if (agreement.asks()) return;
    if (!(await mic.start())) setNote(STUDENT.micBlocked);
  }

  async function send() {
    if (!take || sending) return;
    setSending(true);
    setNote(null);
    const sent = await sendTake(take, promptId);
    setSending(false);
    if (sent.ok) {
      setTake(null);
      onSent(sent.data);
      return;
    }
    if (needsAgreement(sent.code)) agreement.askAgain();
    setNote(STUDENT.notSent);
  }

  const controls = take ? (
    <>
      <Sound label={STUDENT.you} src={url} />
      {note ? <Small alert>{note}</Small> : null}
      <BlackButton disabled={sending} onPress={() => { void send(); }}>
        {sending ? STUDENT.sending : STUDENT.sendTo(coach)}
      </BlackButton>
      {sending ? null : <QuietButton onPress={() => { setNote(null); setTake(null); }}>{STUDENT.recordAgain}</QuietButton>}
    </>
  ) : (
    <>
      {note ? <Small alert>{note}</Small> : null}
      <MicButton recording={mic.recording} busy={false} level={mic.level} onPress={() => { void press(); }} />
      <p aria-live="polite" className="min-h-[24px] text-[19px] text-muted-foreground">
        {mic.recording ? clock(seconds) : idle}
      </p>
    </>
  );
  return { controls: <>{controls}{agreement.screen}</>, busy: mic.recording || take !== null || sending };
}
