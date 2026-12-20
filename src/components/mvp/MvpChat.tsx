"use client";

import { useRef, useState } from "react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import ChatComposer from "@/components/willab/chats/ChatComposer";
import { ChatScroll } from "@/components/willab/chats/ChatWorkspace";
import { ConversationBubble } from "@/components/willab/chats/TakeConversation";

type Drill = { bubble: string | null; clipUrl: string | null };

function clipUrl(body: { clip_base64?: unknown; clip_type?: unknown }): string | null {
  if (typeof body.clip_base64 !== "string" || !body.clip_base64) return null;
  const type = typeof body.clip_type === "string" && body.clip_type ? body.clip_type : "audio/mpeg";
  try {
    const bytes = Uint8Array.from(atob(body.clip_base64), (char) => char.charCodeAt(0));
    return URL.createObjectURL(new Blob([bytes], { type }));
  } catch {
    return null;
  }
}

async function storeRecording(audio: Blob): Promise<Drill> {
  const form = new FormData();
  form.append("audio", audio, "recording.webm");
  const response = await fetch("/api/v2/mvp/recordings", { method: "POST", body: form });
  const body = await response.json().catch(() => null);
  return {
    bubble: typeof body?.bubble === "string" && body.bubble ? body.bubble : null,
    clipUrl: body ? clipUrl(body) : null,
  };
}

export default function MvpChat() {
  const [drills, setDrills] = useState<Drill[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const started = useRef(0);
  const timer = useRef<number | null>(null);

  async function startRecording() {
    if (recording) return;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return;
    }
    const media = new MediaRecorder(stream);
    chunks.current = [];
    media.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
    media.start();
    recorder.current = media;
    started.current = Date.now();
    setElapsedMs(0);
    setRecording(true);
    timer.current = window.setInterval(() => setElapsedMs(Date.now() - started.current), 250);
  }

  function stopClock() {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    setRecording(false);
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
    stopClock();
    const drill = await storeRecording(audio);
    if (drill.bubble || drill.clipUrl) setDrills((list) => [...list, drill]);
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-background">
      <DashboardHeader />
      <ChatScroll className="gap-2 px-3 py-4">
        {drills.map((drill, index) => (
          <div key={`${drill.clipUrl ?? drill.bubble}-${index}`} className="flex flex-col gap-2">
            {drill.bubble ? <ConversationBubble>{drill.bubble}</ConversationBubble> : null}
            {drill.clipUrl ? <audio controls src={drill.clipUrl} /> : null}
          </div>
        ))}
      </ChatScroll>
      <ChatComposer
        idleCenter={<span className="min-w-0 flex-1" />}
        mic={{ start: () => { void startRecording(); } }}
        recording={recording ? { elapsedMs, stop: () => { void stopRecording(); } } : undefined}
      />
    </div>
  );
}
