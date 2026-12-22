"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MvpChat from "@/components/mvp/MvpChat";
import VoiceChat from "@/components/voice/VoiceChat";
import MembersOnly from "@/components/invite/MembersOnly";
import StudentPractice from "@/components/practice/StudentPractice";
import LoadingState from "@/components/willab/LoadingState";
import { practiceNow, type PracticeNow } from "@/services/api/practice";

/** /chat: a coach goes to their students, a coach's student practises with
 *  them, and everyone else gets the voice chat (today's chat until the
 *  backend opens it). */
export default function ChatPageClient() {
  return (
    <MembersOnly>
      <ChatChoice />
    </MembersOnly>
  );
}

function readPilot(): Promise<boolean> {
  return fetch("/api/v2/voice/pilot")
    .then((response) => response.json())
    .then((body) => body?.pilot === true)
    .catch(() => false);
}

/** No answer about a coach never keeps anyone out of the chat. */
async function readNow(): Promise<PracticeNow> {
  const now = await practiceNow().catch(() => null);
  return now?.ok ? now.data : { role: null };
}

function ChatChoice() {
  const router = useRouter();
  const [now, setNow] = useState<PracticeNow | null>(null);
  const [pilot, setPilot] = useState<boolean | null>(null);
  const isCoach = now?.role === "coach";

  useEffect(() => {
    let active = true;
    void readNow().then((read) => { if (active) setNow(read); });
    void readPilot().then((read) => { if (active) setPilot(read); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (isCoach) router.replace("/coach");
  }, [isCoach, router]);

  if (now?.role === "student") return <StudentPractice first={now} />;
  if (now === null || isCoach || pilot === null) return <LoadingState placement="viewport" />;
  return pilot ? <VoiceChat /> : <MvpChat />;
}
