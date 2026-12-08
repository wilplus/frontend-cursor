import { useEffect, useRef, useState } from "react";
import { useTakeMic } from "@/hooks/useTakeMic";
import { noteKey } from "@/lib/willab/voiceNoteOutbox";
import { readPractiseOffered } from "@/services/api/consentChoices";
import { takeAtRisk, useLeaveGuard } from "../labLeaveGuard";
import type { RecordedTry } from "./IPhoneMomentHost";

export function useMomentAttempt(held: boolean) {
  const mic = useTakeMic();
  const runtime = useRef(mic);
  runtime.current = mic;
  const [phase, setPhase] = useState<"idle" | "opening" | "recording" | "stopping" | "stopped">("idle");
  const [attempt, setAttempt] = useState<RecordedTry | null>(null);
  const [error, setError] = useState<"micError" | "busy" | "denied" | null>(null);
  const request = useRef(0);
  const owned = useRef(false);
  const started = useRef(false);
  const [seconds, setSeconds] = useState(0);
  const [saved, setSaved] = useState(false);
  useLeaveGuard(phase === "recording" || phase === "stopping" || Boolean(attempt && !saved));

  useEffect(() => () => { request.current++; if (owned.current) runtime.current.cancel(); }, []);
  useEffect(() => {
    if (mic.state.status === "recording" && owned.current) {
      setPhase("recording");
      const clock = () => setSeconds(Math.max(0, Math.floor((performance.now() -
        (runtime.current.getAudioStartedAt() ?? performance.now()) - runtime.current.getPausedMs()) / 1000)));
      const timer = setInterval(clock, 250);
      return () => clearInterval(timer);
    }
    if (mic.state.status === "error" && owned.current) {
      owned.current = false; started.current = false; setPhase("idle"); setError("micError");
    }
    if (mic.state.status === "stopped" && owned.current) {
      owned.current = false; started.current = false;
      const { audioBlob, durationSec } = mic.state;
      if (!audioBlob.size || durationSec <= 0) { setPhase("idle"); setError("micError"); return; }
      setAttempt({ id: noteKey(), audio: audioBlob, durationMs: Math.round(durationSec * 1000) });
      setPhase("stopped");
    }
  }, [mic.state]);
  async function start() {
    if (started.current) return;
    if (held || takeAtRisk()) { setError("busy"); return; }
    started.current = true;
    const id = ++request.current;
    setError(null); setPhase("opening"); setSeconds(0);
    try {
      const allowed = await readPractiseOffered();
      if (id !== request.current) return;
      if (!allowed) { setError("denied"); setPhase("idle"); started.current = false; return; }
      if (takeAtRisk()) { setError("busy"); setPhase("idle"); started.current = false; return; }
      owned.current = true;
      await runtime.current.start();
      if (id !== request.current) runtime.current.cancel();
    } catch {
      if (id === request.current) { owned.current = false; started.current = false; setError("micError"); setPhase("idle"); }
    }
  }
  function reset() {
    request.current++;
    if (owned.current) runtime.current.cancel();
    owned.current = false; started.current = false; setSaved(false); setError(null); setAttempt(null); setPhase("idle");
  }
  function stop() {
    if (!owned.current || phase !== "recording") return;
    setPhase("stopping");
    void runtime.current.stop().catch(() => { reset(); setError("micError"); });
  }
  return { phase, error, attempt, seconds, saved, markSaved: () => setSaved(true), start, stop, reset };
}
