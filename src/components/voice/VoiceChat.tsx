"use client";

import { useEffect, useRef, useState } from "react";
import { DashboardAccountMenu } from "@/components/dashboard/DashboardHeader";

type Copy = Record<string, string>;
type Sentence = { id: string; text: string };
type Consent = { placeholder?: string; recording?: string; voice_clone?: string };
type SessionBody = {
  copy?: Copy;
  consent?: Consent;
  has_consent?: boolean;
  has_voice?: boolean;
  enrollment?: Sentence[];
  enrollment_count?: number;
  sentence?: Sentence | null;
  session_id?: string;
};

function enrollmentLine(body: SessionBody): Sentence | null {
  const lines = body.enrollment || [];
  if (body.has_voice || !lines.length) return null;
  return lines[body.enrollment_count || 0] || null;
}

function nextLine(body: SessionBody): { kind: string; sentence: Sentence | null; note: string | null } {
  const enrolled = enrollmentLine(body);
  if (enrolled) return { kind: "enroll", sentence: enrolled, note: body.copy?.enrollment_intro || null };
  const sentence = body.sentence || null;
  return { kind: "first", sentence, note: sentence ? null : body.copy?.no_sentence || null };
}

function label(copy: Copy, key: string, fallback: string): string {
  return copy[key] || fallback;
}

function recorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac"];
  return types.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function fileName(type: string): string {
  if (type.includes("mp4") || type.includes("aac") || type.includes("m4a")) return "recording.mp4";
  if (type.includes("ogg")) return "recording.ogg";
  return "recording.webm";
}

function lineTone(index: number, current: number): string {
  if (index < current) return "text-muted-foreground/50";
  return "text-muted-foreground";
}

function progressText(copy: Copy, current: number, total: number): string | null {
  if (!copy.progress || total < 1) return null;
  return copy.progress.replace("{n}", String(current)).replace("{total}", String(total));
}

function EnrollmentList({
  lines,
  current,
}: {
  lines: Sentence[];
  current: number;
}) {
  const now = lines[current];
  return (
    <div className="flex flex-col gap-8">
      {now ? (
        <p className="font-heading text-[32px] leading-[1.15] tracking-tight text-foreground">{now.text}</p>
      ) : null}
      <ol className="flex flex-col gap-2">
        {lines.map((line, index) => (
          index === current ? null : (
            <li key={line.id} className={`text-[14px] leading-5 ${lineTone(index, current)}`}>
              {line.text}
            </li>
          )
        ))}
      </ol>
    </div>
  );
}

function TakePlayers({
  takeUrl,
  clipUrl,
  youLabel,
  lineLabel,
}: {
  takeUrl: string | null;
  clipUrl: string | null;
  youLabel: string;
  lineLabel: string;
}) {
  if (!takeUrl && !clipUrl) return null;
  return (
    <div className="flex flex-col gap-3">
      {takeUrl ? (
        <div className="rounded-[28px] bg-muted px-5 py-4">
          <p className="mb-2 text-[13px] text-muted-foreground">{youLabel}</p>
          <audio controls src={takeUrl} className="w-full" />
        </div>
      ) : null}
      {clipUrl ? (
        <div className="rounded-[28px] bg-muted px-5 py-4">
          <p className="mb-2 text-[13px] text-muted-foreground">{lineLabel}</p>
          <audio controls autoPlay src={clipUrl} className="w-full" />
        </div>
      ) : null}
    </div>
  );
}

function VoiceStream({
  lines,
  current,
  sentence,
  note,
  steps,
  clipUrl,
  takeUrl,
  youLabel,
  lineLabel,
  progress,
}: {
  lines: Sentence[];
  current: number;
  sentence: Sentence | null;
  note: string | null;
  steps: string[];
  clipUrl: string | null;
  takeUrl: string | null;
  youLabel: string;
  lineLabel: string;
  progress: string | null;
}) {
  const showList = lines.length > 0 && current < lines.length;
  return (
    <main className={`mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col gap-8 overflow-y-auto px-6 py-8 ${showList ? "" : "justify-center"}`}>
      {progress ? <p className="text-[13px] tracking-wide text-muted-foreground">{progress}</p> : null}
      {note ? <p className="text-[16px] leading-7 text-muted-foreground">{note}</p> : null}
      {showList ? <EnrollmentList lines={lines} current={current} /> : null}
      {!showList && sentence ? (
        <p className="font-heading text-[34px] leading-[1.12] tracking-tight text-foreground">{sentence.text}</p>
      ) : null}
      {steps.length ? (
        <ol className="text-[14px] leading-6 text-muted-foreground" aria-live="polite">
          {steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      ) : null}
      <TakePlayers takeUrl={takeUrl} clipUrl={clipUrl} youLabel={youLabel} lineLabel={lineLabel} />
    </main>
  );
}

function MicButton({
  recording,
  busy,
  level,
  onPress,
}: {
  recording: boolean;
  busy: boolean;
  level: number;
  onPress: () => void;
}) {
  const glow = recording ? 18 + Math.round(level * 28) : 0;
  return (
    <button
      type="button"
      className={`relative flex h-[84px] w-[84px] items-center justify-center rounded-full transition ${recording ? "bg-primary text-primary-foreground" : "bg-foreground text-background"} disabled:opacity-40`}
      style={recording ? { boxShadow: `0 0 0 ${glow}px rgba(255,106,20,0.16)` } : undefined}
      aria-label={recording ? "Stop recording" : "Start recording"}
      aria-pressed={recording}
      disabled={busy}
      onClick={onPress}
    >
      {recording ? (
        <span className="block h-6 w-6 rounded-[6px] bg-primary-foreground" />
      ) : (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M6.5 11.5a5.5 5.5 0 0 0 11 0" />
          <path d="M12 17v3.5" />
        </svg>
      )}
    </button>
  );
}

function ConsentCard({
  consent,
  onAccept,
}: {
  consent: Consent;
  onAccept: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col justify-center gap-5 px-6">
      <p className="font-heading text-[32px] leading-[1.15] text-foreground">{consent.placeholder}</p>
      <p className="text-[16px] leading-7 text-muted-foreground">{consent.recording}</p>
      <button type="button" className="self-start rounded-full bg-foreground px-5 py-3 text-[15px] text-background" onClick={onAccept}>
        {consent.recording}
      </button>
    </main>
  );
}

export default function VoiceChat() {
  const [copy, setCopy] = useState<Copy>({});
  const [consent, setConsent] = useState<Consent | null>(null);
  const [hasConsent, setHasConsent] = useState(false);
  const [sentence, setSentence] = useState<Sentence | null>(null);
  const [lines, setLines] = useState<Sentence[]>([]);
  const [doneCount, setDoneCount] = useState(0);
  const [kind, setKind] = useState("first");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState(0);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [takeUrl, setTakeUrl] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const following = useRef<string | null>(null);
  const meter = useRef<number | null>(null);
  const audioContext = useRef<AudioContext | null>(null);

  function showSession(body: SessionBody) {
    setCopy(body.copy || {});
    setConsent(body.consent || null);
    setHasConsent(Boolean(body.has_consent));
    setSessionId(body.session_id || null);
    setLines(body.has_voice ? [] : body.enrollment || []);
    setDoneCount(body.enrollment_count || 0);
    const next = nextLine(body);
    setKind(next.kind);
    setSentence(next.sentence);
    setNote(next.note);
  }

  async function startSession() {
    const response = await fetch("/api/v2/voice/session", { method: "POST" });
    const body = await response.json();
    showSession(body);
  }

  useEffect(() => {
    void startSession();
    return () => {
      following.current = null;
    };
  }, []);

  async function acceptConsent() {
    const response = await fetch("/api/v2/voice/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recording: true, voice_clone: true }),
    });
    if (response.ok) setHasConsent(true);
  }

  function stopMeter() {
    if (meter.current) cancelAnimationFrame(meter.current);
    meter.current = null;
    void audioContext.current?.close();
    audioContext.current = null;
    setLevel(0);
  }

  function watchLevel(stream: MediaStream) {
    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    audioContext.current = context;
    const samples = new Uint8Array(analyser.fftSize);
    const tick = () => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) {
        const centered = (sample - 128) / 128;
        sum += centered * centered;
      }
      setLevel(Math.min(1, Math.sqrt(sum / samples.length) * 4));
      meter.current = requestAnimationFrame(tick);
    };
    meter.current = requestAnimationFrame(tick);
  }

  async function startRecording() {
    if (recording || busy || !hasConsent) return;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch {
      setNote(copy.mic_blocked || null);
      return;
    }
    const mime = recorderMime();
    const media = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    chunks.current = [];
    media.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
    media.start(250);
    recorder.current = media;
    watchLevel(stream);
    setClipUrl(null);
    setTakeUrl(null);
    setRecording(true);
  }

  async function stopRecording() {
    const media = recorder.current;
    if (!media) return;
    const audio = await new Promise<Blob>((resolve) => {
      media.onstop = () => resolve(new Blob(chunks.current, { type: media.mimeType || "audio/webm" }));
      media.stop();
      media.stream.getTracks().forEach((track) => track.stop());
    });
    recorder.current = null;
    stopMeter();
    setRecording(false);
    if (!audio.size) return;
    setBusy(true);
    const form = new FormData();
    form.append("audio", audio, fileName(audio.type));
    form.append("kind", kind);
    if (sessionId) form.append("session_id", sessionId);
    if (sentence) form.append("sentence_id", sentence.id);
    const response = await fetch("/api/v2/voice/recordings", { method: "POST", body: form });
    const body = await response.json().catch(() => null);
    if (body?.job_id) {
      void follow(body.job_id);
      return;
    }
    setNote(copy.alignment_failed || null);
    setBusy(false);
  }

  function finishClip(jobId: string, result: { clip_path?: string }) {
    const clip = result.clip_path ? `/api/v2/voice/jobs/${jobId}/clip` : null;
    following.current = null;
    setClipUrl(clip);
    setTakeUrl(clip ? `/api/v2/voice/jobs/${jobId}/take` : null);
    setBusy(false);
    setSteps([]);
    void startSession();
  }

  function finishFailed() {
    following.current = null;
    setNote(copy.alignment_failed || copy.no_sentence || null);
    setBusy(false);
  }

  async function follow(jobId: string) {
    if (following.current) return;
    following.current = jobId;
    setBusy(true);
    while (following.current === jobId) {
      const response = await fetch(`/api/v2/voice/jobs/${jobId}`);
      const body = await response.json().catch(() => null);
      if (Array.isArray(body?.progress_json)) setSteps(body.progress_json);
      if (body?.status === "done") {
        finishClip(jobId, body.result_json || {});
        return;
      }
      if (body?.status === "failed") {
        finishFailed();
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background pt-[env(safe-area-inset-top)] text-foreground">
      <header className="flex h-14 shrink-0 items-center justify-between px-5 text-[15px] text-muted-foreground">
        <span>{label(copy, "app_name", "WillpowerLab")}</span>
        <DashboardAccountMenu />
      </header>
      {hasConsent ? (
        <VoiceStream
          lines={lines}
          current={doneCount}
          sentence={sentence}
          note={note}
          steps={steps}
          clipUrl={clipUrl}
          takeUrl={takeUrl}
          youLabel={label(copy, "segment_you", "You")}
          lineLabel={label(copy, "segment_sentence", "Your sentence, fixed")}
          progress={lines.length ? progressText(copy, doneCount + 1, lines.length) : null}
        />
      ) : (
        <ConsentCard consent={consent || {}} onAccept={() => { void acceptConsent(); }} />
      )}
      {hasConsent ? (
        <div className="flex shrink-0 flex-col items-center gap-3 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-2">
          {busy ? <p className="text-[14px] text-muted-foreground">{label(copy, "making_clip", "")}</p> : null}
          <MicButton
            recording={recording}
            busy={busy}
            level={level}
            onPress={() => { void (recording ? stopRecording() : startRecording()); }}
          />
        </div>
      ) : null}
    </div>
  );
}
