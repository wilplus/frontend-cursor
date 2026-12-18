"use client";

import { useMemo, useRef, useState } from "react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import ChatComposer from "@/components/willab/chats/ChatComposer";
import ChatWorkspace, { ChatScroll } from "@/components/willab/chats/ChatWorkspace";
import { ConversationBubble } from "@/components/willab/chats/TakeConversation";

const REPLY = "You can record, and you get a trembling result.";

type Bubble = { id: string; mine: boolean; text: string };
type Chat = { id: string; title: string; bubbles: Bubble[] };

function newChat(index: number): Chat {
  return { id: `chat-${index}`, title: index === 1 ? "New chat" : `New chat ${index}`, bubbles: [] };
}

async function ask(question: string): Promise<string> {
  const response = await fetch("/api/v2/chat/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const body = await response.json().catch(() => null);
  return typeof body?.answer === "string" && body.answer ? body.answer : REPLY;
}

async function storeRecording(audio: Blob): Promise<number | null> {
  const form = new FormData();
  form.append("audio", audio, "recording.webm");
  const response = await fetch("/api/v2/mvp/recordings", { method: "POST", body: form });
  const body = await response.json().catch(() => null);
  return typeof body?.tremble_score === "number" ? body.tremble_score : null;
}

export default function MvpChat() {
  const [chats, setChats] = useState<Chat[]>([newChat(1)]);
  const [openId, setOpenId] = useState("chat-1");
  const [draft, setDraft] = useState("");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [recording, setRecording] = useState(false);
  const next = useRef(2);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const started = useRef(0);
  const timer = useRef<number | null>(null);
  const open = useMemo(() => chats.find((chat) => chat.id === openId) ?? chats[0], [chats, openId]);

  function addBubbles(bubbles: Bubble[]) {
    setChats((list) => list.map((chat) => chat.id === open.id ? { ...chat, bubbles: [...chat.bubbles, ...bubbles] } : chat));
  }

  async function sendText(text: string) {
    const question = text.trim();
    if (!question) return false;
    setDraft("");
    addBubbles([{ id: `me-${Date.now()}`, mine: true, text: question }]);
    const answer = await ask(question);
    addBubbles([{ id: `them-${Date.now()}`, mine: false, text: answer }]);
    return true;
  }

  async function startRecording() {
    if (recording) return;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
    if (score !== null) addBubbles([{ id: `score-${Date.now()}`, mine: false, text: String(score) }]);
  }

  const sidebar = (
    <div className="flex min-h-0 flex-1 flex-col px-2 pb-3 pt-2">
      <nav aria-label="Chats" className="min-h-0 flex-1 overflow-y-auto">
        {chats.map((chat) => (
          <button
            key={chat.id}
            type="button"
            aria-current={chat.id === open.id ? "page" : undefined}
            onClick={() => setOpenId(chat.id)}
            className="flex min-h-11 w-full items-center rounded-lg px-2 text-left text-[15px] hover:bg-accent"
          >
            {chat.title}
          </button>
        ))}
      </nav>
      <button
        type="button"
        data-new-chat
        onClick={() => {
          const chat = newChat(next.current);
          next.current += 1;
          setChats((list) => [chat, ...list]);
          setOpenId(chat.id);
        }}
        className="mt-2 flex min-h-12 w-full items-center justify-center rounded-full bg-foreground font-semibold text-background"
      >
        New chat
      </button>
    </div>
  );

  return (
    <div className="flex h-[100dvh] flex-col bg-background">
      <DashboardHeader />
      <ChatWorkspace sidebar={sidebar} viewKey={open.id}>
        <ChatScroll className="gap-2 px-3 py-4">
          {open.bubbles.map((bubble) => (
            <ConversationBubble key={bubble.id} speaker={bubble.mine}>{bubble.text}</ConversationBubble>
          ))}
        </ChatScroll>
        <ChatComposer
          value={draft}
          onValue={setDraft}
          onSend={sendText}
          mic={{ start: () => { void startRecording(); } }}
          recording={recording ? { elapsedMs, stop: () => { void stopRecording(); } } : undefined}
        />
      </ChatWorkspace>
    </div>
  );
}
