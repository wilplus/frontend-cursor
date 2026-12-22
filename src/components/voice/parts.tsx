"use client";

import type { ReactNode } from "react";
import type { Chat, Consent, Copy, Progress, Sentence, Turn } from "./types";
import { fill } from "./types";

const ICON = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, "aria-hidden": true };

export function Sidebar({
  copy,
  chats,
  activeId,
  open,
  onPick,
  onNew,
  onClose,
}: {
  copy: Copy;
  chats: Chat[];
  activeId: string | null;
  open: boolean;
  onPick: (id: string) => void;
  onNew: () => void;
  onClose: () => void;
}) {
  return (
    <>
      {open ? <button type="button" aria-label="Close" className="fixed inset-0 z-10 bg-black/20 md:hidden" onClick={onClose} /> : null}
      <aside className={`${open ? "flex" : "hidden"} fixed inset-y-0 left-0 z-20 w-72 flex-col border-r border-black/5 bg-[#f7f8fa] pt-[env(safe-area-inset-top)] md:static md:flex md:w-64`}>
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <span className="text-[15px] font-medium text-foreground">{copy.app_name || "WillpowerLab"}</span>
          <button type="button" aria-label="New chat" className="flex h-9 w-9 items-center justify-center rounded-full text-foreground hover:bg-black/5" onClick={onNew}>
            <svg {...ICON}><path d="M12 5v14M5 12h14" /></svg>
          </button>
        </div>
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pb-4">
          {chats.map((chat) => (
            <button
              key={chat.id}
              type="button"
              aria-current={chat.id === activeId ? "page" : undefined}
              className={`rounded-xl px-3 py-2.5 text-left ${chat.id === activeId ? "bg-white shadow-sm" : "hover:bg-black/5"}`}
              onClick={() => onPick(chat.id)}
            >
              <span className="block truncate text-[14px] text-foreground">{chat.title}</span>
              {chat.progress ? (
                <span className="block text-[12px] text-muted-foreground">{fill(copy.progress, chat.progress)}</span>
              ) : null}
            </button>
          ))}
        </nav>
      </aside>
    </>
  );
}

/** The ladder: one step per sentence, the done ones dark. */
export function Ladder({ copy, progress }: { copy: Copy; progress: Progress }) {
  if (!progress || progress.total < 1) return null;
  const steps = Array.from({ length: progress.total }, (_, index) => index + 1);
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-1.5">
      <p className="text-[13px] text-muted-foreground">{fill(copy.progress, progress)}</p>
      <div className="flex w-full gap-[3px]" aria-hidden="true">
        {steps.map((step) => (
          <span key={step} className={`h-1.5 flex-1 rounded-full ${stepTone(step, progress.n)}`} />
        ))}
      </div>
    </div>
  );
}

function stepTone(step: number, current: number): string {
  if (step < current) return "bg-foreground";
  if (step === current) return "bg-foreground/40";
  return "bg-foreground/10";
}

export function MenuButton({ onPress }: { onPress: () => void }) {
  return (
    <button type="button" aria-label="Chats" className="flex h-9 w-9 items-center justify-center rounded-full text-foreground hover:bg-black/5 md:hidden" onClick={onPress}>
      <svg {...ICON}><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l.9-4.4A8 8 0 1 1 20 12Z" /></svg>
    </button>
  );
}

function CoachText({ children }: { children: ReactNode }) {
  return <p className="max-w-[85%] text-[16px] leading-7 text-foreground">{children}</p>;
}

function Clip({ label, src, autoPlay, mine }: { label: string; src: string; autoPlay?: boolean; mine?: boolean }) {
  return (
    <div className={`w-full max-w-sm rounded-3xl px-4 py-3 shadow-sm ${mine ? "self-end bg-white" : "self-start bg-[#e9eef5]"}`}>
      <p className="mb-1.5 text-[13px] text-muted-foreground">{label}</p>
      <audio controls autoPlay={autoPlay} src={src} className="h-10 w-full" />
    </div>
  );
}

function coachWords(turn: Turn, copy: Copy): string[] {
  if (turn.status === "failed") return [copy.alignment_failed].filter(Boolean);
  if (turn.status !== "done") return [];
  const words: string[] = [];
  if (turn.pattern && turn.word && copy.found) words.push(fill(copy.found, { word: turn.word }));
  if (turn.say) words.push(turn.say);
  if (!words.length && !turn.pattern && copy.sounds_right) words.push(copy.sounds_right);
  return words;
}

export function TurnView({ turn, copy, fresh }: { turn: Turn; copy: Copy; fresh: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {turn.sentence ? <p className="max-w-sm self-end text-right text-[13px] leading-5 text-muted-foreground">{turn.sentence}</p> : null}
      {turn.take_url ? <Clip mine label={copy.segment_you || "You"} src={turn.take_url} /> : null}
      {coachWords(turn, copy).map((line) => <CoachText key={line}>{line}</CoachText>)}
      {turn.clip_url ? <Clip label={copy.segment_sentence || "Your sentence, fixed"} src={turn.clip_url} autoPlay={fresh} /> : null}
    </div>
  );
}

export function Working({ steps }: { steps: string[] }) {
  if (!steps.length) return null;
  return (
    <ol className="flex flex-col gap-1 text-[14px] leading-6 text-muted-foreground" aria-live="polite">
      {steps.map((step) => <li key={step}>{step}</li>)}
    </ol>
  );
}

export function Prompt({ note, sentence, others, current }: { note: string | null; sentence: Sentence | null; others?: Sentence[]; current?: number }) {
  if (!sentence && !note) return null;
  return (
    <div className="flex flex-col gap-3">
      {note ? <CoachText>{note}</CoachText> : null}
      {sentence ? (
        <div className="rounded-3xl bg-white px-6 py-5 shadow-sm">
          <p className="font-heading text-[26px] leading-[1.2] tracking-tight text-foreground md:text-[30px]">{sentence.text}</p>
        </div>
      ) : null}
      {others?.length ? <OtherLines lines={others} current={current || 0} /> : null}
    </div>
  );
}

function OtherLines({ lines, current }: { lines: Sentence[]; current: number }) {
  return (
    <ol className="flex flex-col gap-1.5 px-2">
      {lines.map((line, index) => (
        index === current ? null : (
          <li key={line.id} className={`text-[14px] leading-5 ${index < current ? "text-muted-foreground/50 line-through" : "text-muted-foreground"}`}>
            {line.text}
          </li>
        )
      ))}
    </ol>
  );
}

export function MicButton({ recording, busy, level, onPress }: { recording: boolean; busy: boolean; level: number; onPress: () => void }) {
  const ring = recording ? 10 + Math.round(level * 26) : 0;
  return (
    <button
      type="button"
      className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-foreground text-background shadow-lg disabled:opacity-40"
      style={recording ? { boxShadow: `0 0 0 ${ring}px rgba(15,23,42,0.08)` } : undefined}
      aria-label={recording ? "Stop recording" : "Start recording"}
      aria-pressed={recording}
      disabled={busy}
      onClick={onPress}
    >
      {recording ? (
        <span className="block h-6 w-6 rounded-[6px] bg-background" />
      ) : (
        <svg {...ICON} width={28} height={28}>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M6.5 11.5a5.5 5.5 0 0 0 11 0" />
          <path d="M12 17v3.5" />
        </svg>
      )}
    </button>
  );
}

export function ConsentCard({ consent, onAccept }: { consent: Consent; onAccept: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-5 px-6">
      <p className="font-heading text-[30px] leading-[1.15] text-foreground">{consent.placeholder}</p>
      <p className="text-[16px] leading-7 text-muted-foreground">{consent.recording}</p>
      <button type="button" className="self-start rounded-full bg-foreground px-5 py-3 text-[15px] text-background" onClick={onAccept}>
        {consent.recording}
      </button>
    </div>
  );
}
