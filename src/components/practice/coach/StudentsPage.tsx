"use client";

import Link from "next/link";
import type { CoachStudent } from "@/services/api/practice";
import { BlackButton, Screen, Title, useOnReturn, useShare } from "../ui";
import { COACH, COPIED } from "../words";
import { Tabs, TabTop, WithRoom, type OpenRoom } from "./CoachRoom";

/** Who waits for the coach, then everyone else; the coach's own link. */
export default function StudentsPage() {
  return <WithRoom>{(room, again) => <Students room={room} again={again} />}</WithRoom>;
}

function Students({ room, again }: { room: OpenRoom; again: () => Promise<void> }) {
  const [copied, invite] = useShare(COACH.inviteText, room.path);
  useOnReturn(() => { void again(); });
  const empty = room.students.length === 0;
  return (
    <Screen
      top={<TabTop />}
      tabs={<Tabs />}
      footer={<BlackButton onPress={invite}>{copied ? COPIED : COACH.inviteStudent}</BlackButton>}
    >
      <Title>{empty ? COACH.inviteFirst : COACH.students}</Title>
      <ul className="flex flex-col gap-2">
        {room.students.map((student) => <li key={student.id}><Row student={student} /></li>)}
      </ul>
    </Screen>
  );
}

/** Where a student is, in a few words. */
function standing(student: CoachStudent): string {
  if (student.waiting) return COACH.waitingForYou;
  if (!student.last_answer) return COACH.noRecording;
  return student.last_answer === "good" || student.last_answer === "better" ? COACH.done : COACH.tryingAgain;
}

function Row({ student }: { student: CoachStudent }) {
  return (
    <Link href={`/coach/students/${student.id}`} className="flex min-h-[72px] items-center gap-3 rounded-2xl bg-muted px-4 py-3">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[19px]">{student.name}</span>
        <span className={`block text-[15px] ${student.waiting ? "font-semibold text-[#c24700]" : "text-muted-foreground"}`}>
          {standing(student)}
        </span>
      </span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted-foreground" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
    </Link>
  );
}
