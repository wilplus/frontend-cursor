"use client";

import { useEffect, useState } from "react";
import { DashboardAccountMenu } from "@/components/dashboard/DashboardHeader";
import { practiceNow, type StudentView } from "@/services/api/practice";
import { useTakeRecorder } from "./TakeRecorder";
import { BlackButton, Film, QuietButton, Screen, Small, Takes, Text, Title, useOnReturn, useShare } from "./ui";
import { COPIED, STUDENT } from "./words";

const TAKES = { before: STUDENT.before, after: STUDENT.after, only: STUDENT.you };
/** While a take waits, or its video is still getting ready, look this often. */
const LOOK_AGAIN_MS = 20_000;

/** Whether two answers show the same thing. Links are new on every read, and a
 *  new link would stop a recording or video that is playing. */
function same(a: StudentView, b: StudentView): boolean {
  const shown = (view: StudentView) => [
    view.step, view.prompt?.id, view.take?.id, view.before?.id, view.fix?.id, Boolean(view.fix?.video_url),
  ].join();
  return shown(a) === shown(b);
}

/** The student's one screen: say it, send it, see the one thing to fix, say it
 *  again, hear the difference, go on. What it shows comes from the server. */
export default function StudentPractice({ first }: { first: StudentView }) {
  const [view, setView] = useState(first);
  const [goOn, setGoOn] = useState(false);

  function show(next: StudentView) {
    setView(next);
    setGoOn(false);
  }
  async function read(newLinks = false) {
    const now = await practiceNow();
    if (!now.ok || now.data.role !== "student") return;
    const next = now.data;
    setView((shown) => (newLinks || !same(shown, next) ? next : shown));
  }

  const waiting = view.step === "waiting" && !goOn;
  const looking = waiting || (view.fix !== null && !view.fix.video_url);
  useEffect(() => {
    if (!looking) return;
    const timer = setInterval(() => { void read(); }, LOOK_AGAIN_MS);
    return () => clearInterval(timer);
  }, [looking]);

  if (waiting) return <Waiting view={view} onRecordAgain={() => setGoOn(true)} onRead={read} />;
  if ((view.step === "good" || view.step === "better") && !goOn) {
    return <Finished view={view} onNext={() => setGoOn(true)} onRead={read} />;
  }
  return <Record view={view} onSent={show} onRead={read} />;
}

type Part = { view: StudentView; onRead: (newLinks?: boolean) => Promise<void> };

function Top({ name }: { name: string }) {
  return (
    <>
      <span className="truncate text-[19px]">{name}</span>
      <DashboardAccountMenu />
    </>
  );
}

function Record({ view, onSent, onRead }: Part & { onSent: (next: StudentView) => void }) {
  const fixing = view.step === "fix" || view.step === "not_yet";
  const recorder = useTakeRecorder({
    coach: view.coach.name,
    promptId: view.prompt?.id ?? null,
    idle: fixing ? STUDENT.tapToTryAgain : STUDENT.tapToRecord,
    onSent,
  });
  useOnReturn(() => { if (!recorder.busy) void onRead(); });
  const prompt = view.prompt?.text || "";
  return (
    <Screen top={<Top name={view.coach.name} />} footer={recorder.controls}>
      {fixing && view.fix ? <Fixing view={view} onRead={onRead} /> : <Title>{prompt}</Title>}
      {fixing ? <Text>{prompt}</Text> : null}
    </Screen>
  );
}

function Fixing({ view, onRead }: Part) {
  const video = view.fix?.video_url;
  return (
    <>
      <div className="flex flex-col gap-1">
        <Small>{view.step === "not_yet" ? STUDENT.notYet : STUDENT.workOnThis}</Small>
        <Title>{view.fix?.title}</Title>
      </div>
      {video ? <Film src={video} label={view.fix?.title || ""} onBroken={() => { void onRead(true); }} /> : <Text>{STUDENT.videoComing}</Text>}
    </>
  );
}

function Waiting({ view, onRecordAgain, onRead }: Part & { onRecordAgain: () => void }) {
  const [copied, tell] = useShare(STUDENT.tellText, "/coach");
  useOnReturn(() => { void onRead(); });
  const name = view.coach.name;
  return (
    <Screen
      top={<Top name={name} />}
      footer={(
        <>
          <BlackButton onPress={tell}>{copied ? COPIED : STUDENT.tell(name)}</BlackButton>
          <QuietButton onPress={onRecordAgain}>{STUDENT.recordAgain}</QuietButton>
        </>
      )}
    >
      <Title>{STUDENT.sentTo(name)}</Title>
      <Text>{STUDENT.willAnswer(name)}</Text>
      <Takes before={view.before} take={view.take} words={TAKES} onBroken={() => { void onRead(true); }} />
    </Screen>
  );
}

function Finished({ view, onNext, onRead }: Part & { onNext: () => void }) {
  return (
    <Screen top={<Top name={view.coach.name} />} footer={<BlackButton onPress={onNext}>{STUDENT.next}</BlackButton>}>
      <Title>{view.step === "better" ? STUDENT.better : STUDENT.good}</Title>
      <Takes before={view.before} take={view.take} words={TAKES} onBroken={() => { void onRead(true); }} />
    </Screen>
  );
}
