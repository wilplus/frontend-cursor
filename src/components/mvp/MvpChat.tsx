"use client";

import { useRef, useState } from "react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import ChatComposer from "@/components/willab/chats/ChatComposer";
import { ChatScroll } from "@/components/willab/chats/ChatWorkspace";
import { ConversationBubble } from "@/components/willab/chats/TakeConversation";

async function storeRecording(audio: Blob): Promise<number | null> {
  const form = new FormData();
  form.append("audio", audio, "recording.webm");
  const response = await fetch("/api/v2/mvp/recordings", { method: "POST", body: form });
  const body = await response.json().catch(() => null);
  return typeof body?.tremble_score === "number" ? body.tremble_score : null;
}

export default function MvpChat() {
  const [results, setResults] = useState<string[]>([]);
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
    const score = await storeRecording(audio);
    if (score !== null) setResults((list) => [...list, String(score)]);
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-background">
      <DashboardHeader />
      <ChatScroll className="gap-2 px-3 py-4">
        {results.map((score, index) => (
          <ConversationBubble key={`${score}-${index}`}>{score}</ConversationBubble>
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
