"use client";

import { useEffect, useState } from "react";
import { addPrompt, coachPrompts, removePrompt, type Prompt } from "@/services/api/practice";
import { BackButton, BlackButton, Field, Screen, Small, Text, Title } from "../ui";
import { COACH } from "../words";
import { Nothing, Tabs, TabTop, useRead, WithRoom } from "./CoachRoom";

/** What students are asked to say, one after another. */
export default function PromptsPage() {
  return <WithRoom>{() => <Prompts />}</WithRoom>;
}

function Prompts() {
  const { data, failed, again } = useRead(coachPrompts);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => { if (data) setPrompts(data.prompts); }, [data]);
  if (!data) return <Nothing failed={failed} onAgain={() => { void again(); }} />;
  if (adding) {
    return <Adding onDone={(next) => { if (next) setPrompts(next); setAdding(false); }} />;
  }

  async function remove(id: string) {
    setNote(null);
    const left = await removePrompt(id);
    if (left.ok) setPrompts(left.data.prompts);
    else setNote(COACH.notSaved);
  }
  return (
    <Screen
      top={<TabTop />}
      tabs={<Tabs />}
      footer={(
        <>
          {note ? <Small alert>{note}</Small> : null}
          <BlackButton onPress={() => setAdding(true)}>{COACH.addOne}</BlackButton>
        </>
      )}
    >
      <Title>{COACH.whatTheySay}</Title>
      <ol className="flex flex-col gap-2">
        {prompts.map((prompt) => (
          <li key={prompt.id ?? prompt.text} className="flex min-h-[60px] items-center gap-2 rounded-2xl bg-muted py-2 pl-4 pr-2">
            <div className="min-w-0 flex-1"><Text>{prompt.text}</Text></div>
            {prompts.length > 1 && prompt.id ? <RemoveOne label={prompt.text} onSure={() => { void remove(String(prompt.id)); }} /> : null}
          </li>
        ))}
      </ol>
    </Screen>
  );
}

function RemoveOne({ label, onSure }: { label: string; onSure: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <button
      type="button"
      aria-label={`${sure ? COACH.removeSure : COACH.remove}: ${label}`}
      className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl px-2 text-[15px] ${sure ? "text-[#c24700]" : "text-muted-foreground"}`}
      onBlur={() => setSure(false)}
      onClick={() => { if (sure) onSure(); else setSure(true); }}
    >
      {sure ? COACH.remove : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      )}
    </button>
  );
}

function Adding({ onDone }: { onDone: (prompts: Prompt[] | null) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function add() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setNote(null);
    const added = await addPrompt(text.trim());
    setBusy(false);
    if (added.ok) onDone(added.data.prompts);
    else setNote(COACH.notSaved);
  }
  return (
    <Screen
      top={<BackButton onPress={() => onDone(null)}>{COACH.prompts}</BackButton>}
      footer={(
        <>
          {note ? <Small alert>{note}</Small> : null}
          <BlackButton disabled={!text.trim() || busy} onPress={() => { void add(); }}>{COACH.add}</BlackButton>
        </>
      )}
    >
      <Title>{COACH.whatToSay}</Title>
      <Field label={COACH.whatToSay} value={text} onChange={setText} onEnter={() => { void add(); }} maxLength={200} />
    </Screen>
  );
}
