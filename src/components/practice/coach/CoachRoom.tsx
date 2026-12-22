"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { DashboardAccountMenu } from "@/components/dashboard/DashboardHeader";
import LoadingState from "@/components/willab/LoadingState";
import { coachHome, openRoom, type CoachHome, type Result } from "@/services/api/practice";
import { BackLink, BlackButton, Choice, Field, Screen, Small, Title } from "../ui";
import { COACH } from "../words";

export type OpenRoom = Extract<CoachHome, { open: true }>;
type ClosedRoom = Extract<CoachHome, { open: false }>;

/** Read something for a screen and read it again on demand. The last good
 *  answer stays on the screen when a later read fails. */
export function useRead<T>(read: () => Promise<Result<T>>): { data: T | null; failed: number | null; again: () => Promise<void> } {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState<number | null>(null);
  const active = useRef(true);
  const latest = useRef(read);
  latest.current = read;
  const again = useCallback(async () => {
    const got = await latest.current();
    if (!active.current) return;
    if (got.ok) setData(got.data);
    setFailed(got.ok ? null : got.status);
  }, []);
  useEffect(() => {
    active.current = true;
    void again();
    return () => { active.current = false; };
  }, [again]);
  return { data, failed, again };
}

/** What to show while a screen has nothing yet: the wait, or why not. */
export function Nothing({ failed, onAgain }: { failed: number | null; onAgain: () => void }) {
  if (failed === null) return <LoadingState placement="viewport" />;
  if (failed === 403) {
    return (
      <Screen top={<><span /><DashboardAccountMenu /></>}>
        <Title>{COACH.onlyCoaches}</Title>
      </Screen>
    );
  }
  return (
    <Screen footer={<BlackButton onPress={onAgain}>{COACH.tryAgain}</BlackButton>}>
      <Title>{COACH.notLoaded}</Title>
    </Screen>
  );
}

/** A coach's page: the first time, two questions; after that, the page. */
export function WithRoom({ children }: { children: (room: OpenRoom, again: () => Promise<void>) => ReactNode }) {
  const { data, failed, again } = useRead(coachHome);
  if (!data) return <Nothing failed={failed} onAgain={() => { void again(); }} />;
  if (!data.open) return <Setup room={data} onOpen={again} />;
  return <>{children(data, again)}</>;
}

function Setup({ room, onOpen }: { room: ClosedRoom; onOpen: () => Promise<void> }) {
  const [name, setName] = useState(room.name);
  const [named, setNamed] = useState(false);
  const [kind, setKind] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function open() {
    if (!kind || busy) return;
    setBusy(true);
    setNote(null);
    const opened = await openRoom(name.trim(), kind);
    if (opened.ok) await onOpen();
    else setNote(COACH.notSaved);
    setBusy(false);
  }

  if (!named) {
    const next = () => { if (name.trim()) setNamed(true); };
    return (
      <Screen footer={<BlackButton disabled={!name.trim()} onPress={next}>{COACH.next}</BlackButton>}>
        <Title>{COACH.yourName}</Title>
        <Field label={COACH.yourName} value={name} onChange={setName} onEnter={next} maxLength={60} />
      </Screen>
    );
  }
  return (
    <Screen
      footer={(
        <>
          {note ? <Small alert>{note}</Small> : null}
          <BlackButton disabled={!kind || busy} onPress={() => { void open(); }}>{COACH.next}</BlackButton>
        </>
      )}
    >
      <Title>{COACH.whatCoach}</Title>
      <div role="radiogroup" aria-label={COACH.whatCoach} className="flex flex-col gap-2">
        {room.kinds.map((one) => (
          <Choice key={one.id} title={one.name} picked={kind === one.id} onPick={() => setKind(one.id)} />
        ))}
      </div>
    </Screen>
  );
}

const TABS = [
  { href: "/coach", label: COACH.students, icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c1.9.9 3 2.9 3 5.5" },
  { href: "/coach/videos", label: COACH.videos, icon: "M4 6h11v12H4zM15 10l5-3v10l-5-3" },
  { href: "/coach/prompts", label: COACH.prompts, icon: "M4 5h16v11H9l-5 4z" },
] as const;

/** The three places a coach goes, at the bottom of the phone. */
export function Tabs() {
  const path = usePathname();
  return (
    <nav className="shrink-0 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex w-full max-w-[480px]">
        {TABS.map((tab) => {
          const here = path === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={here ? "page" : undefined}
              className={`flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 text-[15px] ${here ? "font-semibold text-foreground" : "text-muted-foreground"}`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={tab.icon} /></svg>
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function TabTop() {
  return <><span /><DashboardAccountMenu /></>;
}

export function PushedTop({ href, back }: { href: string; back: string }) {
  return <BackLink href={href}>{back}</BackLink>;
}
