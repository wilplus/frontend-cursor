"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addFix, coachFixes, type Fix } from "@/services/api/practice";
import { BackButton, BlackButton, Field, Screen, Small, Title, useOnReturn } from "../ui";
import { COACH } from "../words";
import { Nothing, Tabs, TabTop, useRead, WithRoom } from "./CoachRoom";

const STATE = { none: COACH.noVideoYet, preparing: COACH.preparing, ready: COACH.ready, failed: COACH.failed } as const;

/** The things this coach fixes, each with their own video, recorded once. */
export default function VideosPage() {
  return <WithRoom>{() => <Videos />}</WithRoom>;
}

function Videos() {
  const router = useRouter();
  const { data, failed, again } = useRead(coachFixes);
  const [adding, setAdding] = useState(false);
  useOnReturn(() => { void again(); });
  if (!data) return <Nothing failed={failed} onAgain={() => { void again(); }} />;
  if (adding) return <Adding onBack={() => setAdding(false)} onDone={(fix) => router.push(`/coach/videos/${fix.id}`)} />;
  return (
    <Screen top={<TabTop />} tabs={<Tabs />} footer={<BlackButton onPress={() => setAdding(true)}>{COACH.addOne}</BlackButton>}>
      <Title>{COACH.yourVideos}</Title>
      <ul className="flex flex-col gap-2">
        {data.fixes.map((fix) => <li key={fix.id}><Row fix={fix} /></li>)}
      </ul>
    </Screen>
  );
}

function Row({ fix }: { fix: Fix }) {
  const state = fix.video ?? "none";
  return (
    <Link href={`/coach/videos/${fix.id}`} className="flex min-h-[72px] flex-col justify-center rounded-2xl bg-muted px-4 py-3">
      <span className="block text-[19px] leading-snug">{fix.title}</span>
      <span className={`block text-[15px] ${state === "failed" ? "text-[#c24700]" : "text-muted-foreground"}`}>{STATE[state]}</span>
    </Link>
  );
}

function Adding({ onBack, onDone }: { onBack: () => void; onDone: (fix: Fix) => void }) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function add() {
    if (!title.trim() || busy) return;
    setBusy(true);
    setNote(null);
    const added = await addFix(title.trim());
    setBusy(false);
    if (added.ok) onDone(added.data);
    else setNote(COACH.notSaved);
  }
  return (
    <Screen
      top={<BackButton onPress={onBack}>{COACH.videos}</BackButton>}
      footer={(
        <>
          {note ? <Small alert>{note}</Small> : null}
          <BlackButton disabled={!title.trim() || busy} onPress={() => { void add(); }}>{COACH.next}</BlackButton>
        </>
      )}
    >
      <Title>{COACH.whatToFix}</Title>
      <Field label={COACH.whatToFix} value={title} onChange={setTitle} onEnter={() => { void add(); }} maxLength={80} />
    </Screen>
  );
}
