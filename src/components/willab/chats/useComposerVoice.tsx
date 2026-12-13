"use client";

import { useEffect, useRef, useState } from "react";
import { fetchCoachMoment, type CoachMomentReference } from "@/services/api/coachMoment";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { useVoiceNote } from "../useVoiceNote";
import type { ComposerMic, ComposerRecording, ComposerVoiceDraft } from "./ChatComposer";

const VOICE_COPY = {
  en: { listen: "Play recording", again: "Record again", unavailable: "The microphone is unavailable. Check access and try again.", retry: "Couldn’t send the recording. Try again." },
  pl: { listen: "Odtwórz nagranie", again: "Nagraj ponownie", unavailable: "Mikrofon jest niedostępny. Sprawdź uprawnienia i spróbuj ponownie.", retry: "Nie udało się wysłać nagrania. Spróbuj ponownie." },
};

function usePracticeCheck(source: CoachMomentReference | null | undefined, scope?: string, reply?: string) {
  const [checking, setChecking] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);
  const version = useRef(0);
  useEffect(() => {
    setWithdrawn(false);
    setChecking(false);
    return () => { version.current++; };
  }, [scope, reply, source?.take_session_id, source?.snippet_id]);
  async function verify() {
    if (!source || checking) return false;
    const id = ++version.current;
    setChecking(true);
    const current = await fetchCoachMoment(source).catch(() => null);
    if (id !== version.current) return false;
    setChecking(false);
    setWithdrawn(!!current?.listenOnly);
    return !!current && !current.listenOnly;
  }
  return { checking, withdrawn, verify };
}

export function useComposerVoice({
  onSend: send, maxSeconds, enabled = true, held = false, label, attrs, scope, prepareOnStop = false, ready, onStream,
  practiceReplyId, practiceSource, recordReady = false,
}: {
  onSend: (audio: Blob, durationMs: number, recordingId?: string, practiceReplyId?: string, invited?: boolean, talkIntro?: boolean, direct?: boolean) => Promise<boolean> | boolean;
  maxSeconds: number;
  enabled?: boolean;
  held?: boolean;
  label?: string;
  attrs?: ComposerMic["attrs"];
  scope?: string;
  prepareOnStop?: boolean;
  ready?: boolean;
  onStream?: (stream: MediaStream) => (() => void) | undefined;
  practiceReplyId?: string;
  practiceSource?: CoachMomentReference | null;
  recordReady?: boolean;
}) {
  const copy = VOICE_COPY[useUiLocale()];
  const check = usePracticeCheck(practiceSource, scope, practiceReplyId);
  const [take, setTake] = useState<{
    audio: Blob; durationMs: number; key: string; scope?: string; practiceReplyId?: string; invited?: boolean; talkIntro?: boolean; direct?: boolean;
  } | null>(null);
  const sendOnFinish = useRef(false);
  const capturedSource = useRef<CoachMomentReference | null>(null);
  const capturedIn = useRef(scope);
  const capturedReply = useRef<string | undefined>(undefined);
  const capturedInvitation = useRef(false);
  const capturedIntro = useRef(false);
  const activeScope = useRef(scope);
  activeScope.current = scope;
  const pending = take?.scope === scope ? take : null;
  const audio = !prepareOnStop ? pending?.audio : undefined;
  const [src, setSrc] = useState("");
  const [error, setError] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);
  async function onSend(...args: Parameters<typeof send>) {
    const source = capturedSource.current;
    if (source) {
      const current = await fetchCoachMoment(source).catch(() => null);
      if (!current || current.listenOnly || capturedIn.current !== activeScope.current) return false;
    }
    return send(...args);
  }
  const note = useVoiceNote({
    maxSeconds,
    metered: true,
    onStream,
    onDone: async ({ audio, durationMs, key }) => {
      const recording = { audio, durationMs, key, scope: capturedIn.current, practiceReplyId: capturedReply.current,
        invited: capturedInvitation.current, talkIntro: capturedIntro.current, direct: sendOnFinish.current };
      sendOnFinish.current = false;
      if (recording.scope !== activeScope.current) return;
      if (prepareOnStop || recording.direct) {
        try {
          if (await onSend(audio, durationMs, key, recording.practiceReplyId, recording.invited, recording.talkIntro, recording.direct)) return;
        } catch { /* Keep a failed upload available to retry. */ }
        if (recording.scope !== activeScope.current) return;
        setFailed(true);
      }
      setTake(recording);
    },
    onUnavailable: () => setError(true),
  });

  useEffect(() => {
    if (!audio) return;
    const url = URL.createObjectURL(audio);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [audio]);
  useEffect(() => {
    if (capturedIn.current !== scope && note.phase === "recording") note.cancel();
  }, [note, scope]);

  async function start(fresh = false, talkIntro = false) {
    if (!enabled || held || note.phase !== "idle") return;
    if (ready && !fresh && practiceSource && !await check.verify()) return;
    sendOnFinish.current = false;
    capturedSource.current = ready && !fresh ? practiceSource ?? null : null;
    capturedIn.current = scope;
    capturedReply.current = ready && !fresh ? practiceReplyId : undefined;
    capturedInvitation.current = fresh || recordReady;
    capturedIntro.current = talkIntro;
    setError(false);
    setFailed(false);
    if (prepareOnStop) setTake(null);
    void note.start();
  }

  const mic: ComposerMic | undefined = enabled ? {
    start: () => start(),
    label: audio ? copy.again : label,
    disabled: held || note.phase !== "idle" || check.checking,
    ready: (ready && !check.withdrawn) || recordReady,
    attrs,
  } : undefined;
  const recording: ComposerRecording | undefined = note.phase === "recording" ? {
    levels: note.wave?.slice(-10).map(bar => bar.level),
    elapsedMs: note.elapsedMs, stop: note.send, finishAndSend: () => { if (!sendOnFinish.current) { sendOnFinish.current = true; note.send(); } }, discard: note.cancel, listening: prepareOnStop, attrs,
  } : undefined;
  const voiceDraft: ComposerVoiceDraft | undefined = audio && enabled ? {
    preview: <audio src={src} aria-label={copy.listen} controls preload="metadata" className="h-10 w-40 sm:w-52" />,
    discard: () => { setTake(null); setSrc(""); setFailed(false); },
    send: async () => {
      if (!take || !await onSend(audio, take.durationMs, take.key, take.practiceReplyId, take.invited, take.talkIntro)) return false;
      setTake(null);
      setSrc("");
      setFailed(false);
      return true;
    },
  } : undefined;

  return {
    mic,
    startInvited: () => start(true),
    startTalkIntro: () => start(true, true),
    recording,
    voiceDraft,
    sending: prepareOnStop && (note.phase === "sending" || retrying),
    retry: prepareOnStop && failed && pending ? async () => {
      if (retrying) return;
      setRetrying(true);
      try {
        if (await onSend(pending.audio, pending.durationMs, pending.key, pending.practiceReplyId, pending.invited, pending.talkIntro, pending.direct)) {
          setTake(null);
          setFailed(false);
        }
      } catch { /* The recording still belongs to this draft. */ }
      finally { setRetrying(false); }
    } : undefined,
    error: error ? copy.unavailable : failed && pending ? copy.retry : null,
  };
}
