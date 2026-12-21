"use client";

import { useEffect, useRef, useState } from "react";

type Copy = Record<string, string>;
type Sentence = { id: string; text: string };
type Consent = { placeholder?: string; recording?: string; voice_clone?: string };
type Segment = { id: string; start_ms: number; end_ms: number };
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

function VoiceStream({
  sentence,
  note,
  steps,
  clipUrl,
  segments,
}: {
  sentence: Sentence | null;
  note: string | null;
  steps: string[];
  clipUrl: string | null;
  segments: Segment[];
}) {
  return (
    <main className="flex flex-1 flex-col gap-4 py-6">
      {sentence ? <p className="text-[20px]">{sentence.text}</p> : null}
      {note ? <p className="text-center text-sm text-muted-foreground">{note}</p> : null}
      {steps.length ? (
        <ol className="font-mono text-sm" aria-live="polite">
          {steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      ) : null}
      {clipUrl ? <audio controls autoPlay src={clipUrl} /> : null}
      {segments.length ? (
        <p className="text-sm">{segments.map((segment) => segment.id).join(" · ")}</p>
      ) : null}
    </main>
  );
}

function MicButton({
  recording,
  busy,
  making,
  onPress,
}: {
  recording: boolean;
  busy: boolean;
  making: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      className="h-16 w-16 rounded-full bg-[#F58220] text-white"
      aria-label={recording ? "Stop recording" : "Start recording"}
      disabled={busy}
      onClick={onPress}
    >
      {busy ? making : ""}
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
    <main className="flex flex-1 flex-col gap-4 py-6">
      <p className="text-sm font-semibold">{consent.placeholder}</p>
      <p>{consent.recording}</p>
      <button type="button" className="self-start underline" onClick={onAccept}>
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
  const [kind, setKind] = useState("first");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [segments, setSegments] = useState<Segment[]>([]);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const events = useRef<EventSource | null>(null);

  function showSession(body: SessionBody) {
    setCopy(body.copy || {});
    setConsent(body.consent || null);
    setHasConsent(Boolean(body.has_consent));
    setSessionId(body.session_id || null);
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
  }, []);

  async function acceptConsent() {
    const response = await fetch("/api/v2/voice/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recording: true, voice_clone: true }),
    });
    if (response.ok) setHasConsent(true);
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
    const media = new MediaRecorder(stream);
    chunks.current = [];
    media.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
    media.start();
    recorder.current = media;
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
    setRecording(false);
    setBusy(true);
    const form = new FormData();
    form.append("audio", audio, "recording.webm");
    form.append("kind", kind);
    if (sessionId) form.append("session_id", sessionId);
    if (sentence) form.append("sentence_id", sentence.id);
    const response = await fetch("/api/v2/voice/recordings", { method: "POST", body: form });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body?.job_id) {
      setBusy(false);
      setNote(copy.alignment_failed || null);
      return;
    }
    listen(body.job_id);
  }

  function listen(jobId: string) {
    if (events.current) return;
    const source = new EventSource(`/api/v2/voice/jobs/${jobId}/events`);
    events.current = source;
    source.addEventListener("progress", (event) => {
      const body = JSON.parse((event as MessageEvent).data);
      setSteps(body.progress || []);
    });
    source.addEventListener("done", (event) => {
      const body = JSON.parse((event as MessageEvent).data);
      setClipUrl(body.clip_url || null);
      setSegments(body.segments || []);
      source.close();
      events.current = null;
      setBusy(false);
      if (!body.clip_url) void startSession();
    });
    source.addEventListener("failed", (event) => {
      const body = JSON.parse((event as MessageEvent).data);
      setNote(body.code === "alignment_failed" ? copy.alignment_failed : copy.no_sentence);
      source.close();
      events.current = null;
      setBusy(false);
    });
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[760px] flex-col bg-background px-4">
      <header className="flex h-12 items-center justify-between text-sm">
        <span>{label(copy, "app_name", "WillpowerLab")}</span>
        <a href="/privacy">{label(copy, "privacy", "Privacy")}</a>
      </header>
      {hasConsent ? (
        <VoiceStream sentence={sentence} note={note} steps={steps} clipUrl={clipUrl} segments={segments} />
      ) : (
        <ConsentCard consent={consent || {}} onAccept={() => { void acceptConsent(); }} />
      )}
      {hasConsent ? (
        <div className="flex flex-col items-center gap-2 pb-8">
          <MicButton
            recording={recording}
            busy={busy}
            making={label(copy, "making_clip", "")}
            onPress={() => { void (recording ? stopRecording() : startRecording()); }}
          />
        </div>
      ) : null}
    </div>
  );
}
