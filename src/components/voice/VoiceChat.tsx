"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { DashboardAccountMenu } from "@/components/dashboard/DashboardHeader";
import { ConsentCard, Ladder, MenuButton, MicButton, Prompt, Sidebar, TurnView, Working } from "./parts";
import type { Chat, SessionBody, Step, Turn } from "./types";
import { getJson, nextStep, postJson } from "./types";
import { fileName, useRecorder } from "./useRecorder";

type Job = { status?: string; progress_json?: string[] };

function promptNote(session: SessionBody, step: Step, turns: Turn[]): string | null {
  const copy = session.copy || {};
  if (step.kind === "enroll") return copy.enrollment_intro || null;
  if (step.kind === "retake") return null;
  return (turns.length ? session.say?.next_sentence : session.say?.first_sentence) || null;
}

function runningJob(turns: Turn[]): string | null {
  const last = turns[turns.length - 1];
  if (!last?.job_id) return null;
  return last.status === "queued" || last.status === "running" ? last.job_id : null;
}

/** The voice chat: chats on the left, the ladder on top, one sentence at a time, microphone only. */
export default function VoiceChat() {
  const [session, setSession] = useState<SessionBody | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [steps, setSteps] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const following = useRef<string | null>(null);
  const bottom = useRef<HTMLDivElement | null>(null);
  const mic = useRecorder();
  const copy = session?.copy || {};

  async function loadChats() {
    const body = await getJson<{ chats?: Chat[] }>("/api/v2/voice/chats");
    setChats(body?.chats || []);
  }

  async function loadThread(sessionId: string | undefined): Promise<Turn[]> {
    if (!sessionId) return [];
    const body = await getJson<{ turns?: Turn[] }>(`/api/v2/voice/chats/${sessionId}`);
    const list = body?.turns || [];
    setTurns(list);
    return list;
  }

  async function openChat(request: { session_id?: string; new?: boolean }) {
    following.current = null;
    setMenu(false);
    setNote(null);
    setFresh(null);
    setSteps([]);
    setBusy(false);
    const body = await postJson<SessionBody>("/api/v2/voice/session", request);
    if (!body) return;
    setSession(body);
    const list = await loadThread(body.session_id);
    void loadChats();
    const running = runningJob(list);
    if (running) void follow(running, body.session_id);
  }

  useEffect(() => {
    void openChat({});
    return () => { following.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView?.({ block: "end" });
  }, [turns, steps, session]);

  async function acceptConsent() {
    const ok = await postJson<{ ok?: boolean }>("/api/v2/voice/consent", { recording: true, voice_clone: true });
    if (ok?.ok && session) setSession({ ...session, has_consent: true });
  }

  async function finish(jobId: string, sessionId: string | undefined, failed: boolean) {
    following.current = null;
    setSteps([]);
    const body = await postJson<SessionBody>("/api/v2/voice/session", { session_id: sessionId });
    if (body) setSession(body);
    const list = await loadThread(sessionId);
    void loadChats();
    setFresh(jobId);
    // An enrollment take is not in the thread, so its failure is said here.
    if (failed && !list.some((turn) => turn.job_id === jobId)) setNote(body?.copy?.alignment_failed || null);
    setBusy(false);
  }

  async function follow(jobId: string, sessionId: string | undefined) {
    if (following.current === jobId) return;
    following.current = jobId;
    setBusy(true);
    while (following.current === jobId) {
      const job = await getJson<Job>(`/api/v2/voice/jobs/${jobId}`);
      if (following.current !== jobId) return;
      if (Array.isArray(job?.progress_json)) setSteps(job.progress_json);
      if (job?.status === "done" || job?.status === "failed") {
        await finish(jobId, sessionId, job.status === "failed");
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  async function send(audio: Blob) {
    if (!session) return;
    const step = nextStep(session);
    const form = new FormData();
    form.append("audio", audio, fileName(audio.type));
    form.append("kind", step.kind);
    if (session.session_id) form.append("session_id", session.session_id);
    if (step.sentence) form.append("sentence_id", step.sentence.id);
    setBusy(true);
    const body = await getJson<{ job_id?: string }>("/api/v2/voice/recordings", { method: "POST", body: form });
    if (body?.job_id) {
      if (step.kind !== "enroll") await loadThread(session.session_id);
      void follow(body.job_id, session.session_id);
      return;
    }
    setNote(copy.alignment_failed || null);
    setBusy(false);
  }

  async function pressMic() {
    if (mic.recording) {
      const audio = await mic.stop();
      if (audio) await send(audio);
      return;
    }
    if (busy || !session?.has_consent) return;
    setNote(null);
    setFresh(null);
    if (!(await mic.start())) setNote(copy.mic_blocked || null);
  }

  return (
    <div className="fixed inset-0 z-40 flex bg-[#f4f6f9] text-foreground">
      <Sidebar
        copy={copy}
        chats={chats}
        activeId={session?.session_id || null}
        open={menu}
        onPick={(id) => { void openChat({ session_id: id }); }}
        onNew={() => { void openChat({ new: true }); }}
        onClose={() => setMenu(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col bg-[radial-gradient(120%_70%_at_50%_100%,#dfe7f1_0%,#f4f6f9_60%)] pt-[env(safe-area-inset-top)]">
        <Pane
          session={session}
          turns={turns}
          steps={steps}
          busy={busy}
          note={note}
          fresh={fresh}
          bottom={bottom}
          onMenu={() => setMenu(true)}
          onConsent={() => { void acceptConsent(); }}
        />
        {session?.has_consent ? (
          <footer className="flex shrink-0 justify-center pb-[max(2rem,env(safe-area-inset-bottom))] pt-3">
            <MicButton recording={mic.recording} busy={busy} level={mic.level} onPress={() => { void pressMic(); }} />
          </footer>
        ) : null}
      </div>
    </div>
  );
}

function Pane({
  session,
  turns,
  steps,
  busy,
  note,
  fresh,
  bottom,
  onMenu,
  onConsent,
}: {
  session: SessionBody | null;
  turns: Turn[];
  steps: string[];
  busy: boolean;
  note: string | null;
  fresh: string | null;
  bottom: RefObject<HTMLDivElement | null>;
  onMenu: () => void;
  onConsent: () => void;
}) {
  const copy = session?.copy || {};
  const step = session ? nextStep(session) : null;
  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-3 px-4">
        <MenuButton onPress={onMenu} />
        <div className="flex flex-1 justify-center">{step ? <Ladder copy={copy} progress={step.progress} /> : null}</div>
        <DashboardAccountMenu />
      </header>
      {session && !session.has_consent ? (
        <ConsentCard consent={session.consent || {}} onAccept={onConsent} />
      ) : (
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 py-6">
            {turns.map((turn) => (
              <TurnView key={turn.recording_id} turn={turn} copy={copy} fresh={turn.job_id === fresh} />
            ))}
            <Working steps={steps} />
            {session && step && !busy ? <NextPrompt session={session} step={step} turns={turns} note={note} /> : null}
            <div ref={bottom} />
          </div>
        </main>
      )}
    </>
  );
}

function NextPrompt({ session, step, turns, note }: { session: SessionBody; step: Step; turns: Turn[]; note: string | null }) {
  const enrolling = step.kind === "enroll";
  return (
    <Prompt
      note={note || promptNote(session, step, turns)}
      sentence={step.sentence}
      others={enrolling ? session.enrollment : undefined}
      current={session.enrollment_count || 0}
    />
  );
}
