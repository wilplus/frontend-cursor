"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  answerTake,
  coachFixes,
  coachHome,
  oneStudent,
  type Answer,
  type Fix,
  type OneStudent,
  type Round,
  type ToAnswer,
} from "@/services/api/practice";
import { BlackButton, Choice, QuietButton, Screen, Small, Takes, Text, Title, useOnReturn, useShare, VideoButton } from "../ui";
import { COACH, COPIED } from "../words";
import { Nothing, PushedTop, useRead } from "./CoachRoom";
import { useVideoUpload } from "./useVideoUpload";

const GOOD = "good";
const OUTCOME: Record<Answer, string> = {
  good: COACH.soundedGood,
  fix: COACH.tryingAgain,
  better: COACH.better,
  not_yet: COACH.tryingAgain,
};

/** One student: hear the take, pick one thing, done. */
export default function OneStudentPage({ id }: { id: string }) {
  const { data, failed, again } = useRead(() => oneStudent(id));
  const [sent, setSent] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  if (!data) return <Nothing failed={failed} onAgain={() => { void again(); }} />;
  if (sent) return <Sent student={data} />;

  async function answer(take: ToAnswer, chosen: Answer, fixId?: string): Promise<void> {
    setNote(null);
    const got = await answerTake(take.take.id, chosen, fixId);
    if (got.ok) {
      setSent(true);
      return;
    }
    const newer = got.code === "TAKE_CHANGED";
    setNote(newer ? COACH.changed : COACH.notSent);
    if (newer) await again();
  }

  const shared = { student: data, note, onRead: again };
  if (!data.waiting) return <History {...shared} />;
  return data.waiting.before
    ? <Compare {...shared} waiting={data.waiting} onAnswer={answer} />
    : <PickOne {...shared} waiting={data.waiting} onAnswer={answer} />;
}

type Shared = { student: OneStudent; note: string | null; onRead: () => Promise<void> };
type Answering = Shared & {
  waiting: ToAnswer;
  onAnswer: (take: ToAnswer, answer: Answer, fixId?: string) => Promise<void>;
};

const words = (name: string) => ({ before: COACH.before, after: COACH.after, only: name });

/** The first try: one thing to fix, or it sounds good. A thing with no video
 *  yet opens the camera; the video is kept for every later student. */
function PickOne({ student, waiting, note, onRead, onAnswer }: Answering) {
  const list = useRead(coachFixes);
  const upload = useVideoUpload();
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fixes = list.data?.fixes ?? [];
  const fix = fixes.find((one) => one.id === picked) ?? null;
  const sending = upload.percent !== null;

  async function send(video?: File) {
    if (!picked || busy) return;
    setBusy(true);
    const ready = fix && video ? await upload.send(fix.id, video) : true;
    if (ready) await (fix ? onAnswer(waiting, "fix", fix.id) : onAnswer(waiting, "good"));
    setBusy(false);
  }

  const problem = upload.note ?? note;
  return (
    <Screen
      top={<PushedTop href="/coach" back={COACH.students} />}
      footer={(
        <>
          {problem ? <Small alert>{problem}</Small> : null}
          {sending ? <Small>{COACH.keepOpen}</Small> : null}
          <SendButton fix={fix} name={student.name} percent={upload.percent} disabled={!picked || busy} asks={upload.asks} onSend={send} />
          {upload.screen}
        </>
      )}
    >
      <Title>{student.name}</Title>
      <Text>{waiting.prompt}</Text>
      <Takes before={null} take={waiting.take} words={words(COACH.listen)} onBroken={() => { void onRead(); }} />
      <h2 className="text-[19px] font-semibold">{COACH.fixFirst(student.name)}</h2>
      <div role="radiogroup" aria-label={COACH.fixFirst(student.name)} className="flex flex-col gap-2">
        {fixes.map((one) => (
          <Choice
            key={one.id}
            title={one.title}
            small={hasVideo(one) ? undefined : COACH.noVideoYet}
            picked={picked === one.id}
            onPick={() => { if (!sending) setPicked(one.id); }}
          />
        ))}
        <Choice title={COACH.soundsGood} picked={picked === GOOD} onPick={() => { if (!sending) setPicked(GOOD); }} />
      </div>
    </Screen>
  );
}

const hasVideo = (fix: Fix) => fix.video === "ready" || fix.video === "preparing";

function SendButton({ fix, name, percent, disabled, asks, onSend }: {
  fix: Fix | null;
  name: string;
  percent: number | null;
  disabled: boolean;
  asks: () => boolean;
  onSend: (video?: File) => Promise<void>;
}) {
  if (percent !== null) return <BlackButton disabled onPress={() => undefined}>{COACH.sendingVideo(percent)}</BlackButton>;
  if (fix && !hasVideo(fix)) {
    return <VideoButton disabled={disabled} asks={asks} onPick={(file) => { void onSend(file); }}>{COACH.addVideoAndSend}</VideoButton>;
  }
  return <BlackButton disabled={disabled} onPress={() => { void onSend(); }}>{COACH.sendTo(name)}</BlackButton>;
}

/** A later try: before, after, better or not yet. */
function Compare({ student, waiting, note, onRead, onAnswer }: Answering) {
  const [busy, setBusy] = useState(false);
  async function say(answer: Answer) {
    if (busy) return;
    setBusy(true);
    await onAnswer(waiting, answer);
    setBusy(false);
  }
  return (
    <Screen
      top={<PushedTop href="/coach" back={COACH.students} />}
      footer={(
        <>
          {note ? <Small alert>{note}</Small> : null}
          <BlackButton disabled={busy} onPress={() => { void say("better"); }}>{COACH.better}</BlackButton>
          <QuietButton onPress={() => { void say("not_yet"); }}>{COACH.notYet}</QuietButton>
        </>
      )}
    >
      <Title>{COACH.isBetter}</Title>
      <div className="flex flex-col gap-1">
        <Text>{student.name}</Text>
        {waiting.fix ? <Small>{waiting.fix.title}</Small> : null}
      </div>
      <Takes before={waiting.before} take={waiting.take} words={words(COACH.after)} onBroken={() => { void onRead(); }} />
    </Screen>
  );
}

/** Nothing to answer: what this student did so far, before and after. */
function History({ student, onRead }: Shared) {
  useOnReturn(() => { void onRead(); });
  return (
    <Screen top={<PushedTop href="/coach" back={COACH.students} />}>
      <Title>{student.name}</Title>
      {student.rounds.length === 0 ? <Text>{COACH.noRecording}</Text> : null}
      {student.rounds.map((round, index) => <OneRound key={round.take?.id ?? index} round={round} onRead={onRead} />)}
    </Screen>
  );
}

function OneRound({ round, onRead }: { round: Round; onRead: () => Promise<void> }) {
  return (
    <section className="flex flex-col gap-2">
      <Text>{round.prompt}</Text>
      <Small>{round.fix ? `${round.fix.title} · ${OUTCOME[round.answer]}` : OUTCOME[round.answer]}</Small>
      <Takes before={round.before} take={round.take} words={words(COACH.listen)} onBroken={() => { void onRead(); }} />
    </section>
  );
}

/** Sent: tell them, or go on to whoever waits next. The app sends no mail,
 *  so the coach tells the student in the chat they already use. */
function Sent({ student }: { student: OneStudent }) {
  const router = useRouter();
  const [next, setNext] = useState<string | null>(null);
  const [copied, tell] = useShare(COACH.tellText, "/chat");

  useEffect(() => {
    let active = true;
    void coachHome().then((home) => {
      if (!active || !home.ok || !home.data.open) return;
      setNext(home.data.students.find((one) => one.waiting && one.id !== student.id)?.id ?? null);
    });
    return () => { active = false; };
  }, [student.id]);

  return (
    <Screen
      top={<PushedTop href="/coach" back={COACH.students} />}
      footer={(
        <>
          <BlackButton onPress={tell}>{copied ? COPIED : COACH.tell(student.name)}</BlackButton>
          {next ? <QuietButton onPress={() => router.push(`/coach/students/${next}`)}>{COACH.nextStudent}</QuietButton> : null}
        </>
      )}
    >
      <Title>{COACH.sentTo(student.name)}</Title>
    </Screen>
  );
}
