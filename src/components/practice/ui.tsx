"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

/* -------------------------------------------------------------------------- */
/*  The pieces of every practice screen, in the design the founder approved    */
/*  for the tutor panel: phone first, one column (480 px at most) centred on a */
/*  computer, one thing per screen, one black button at the bottom. Three text */
/*  sizes: 34 for the title, 19 for what you read, 15 for the small line.      */
/* -------------------------------------------------------------------------- */

export function Screen({ top, footer, tabs, children }: {
  top?: ReactNode;
  footer?: ReactNode;
  tabs?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background pt-[env(safe-area-inset-top)] text-foreground">
      <header className="mx-auto flex h-14 w-full max-w-[480px] shrink-0 items-center justify-between px-5">{top}</header>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-[480px] flex-col gap-6 px-5 pb-6 pt-2">{children}</div>
      </main>
      {footer ? (
        <footer className={`mx-auto flex w-full max-w-[480px] shrink-0 flex-col items-center gap-2 px-5 pt-3 ${tabs ? "pb-3" : "pb-[max(1.5rem,env(safe-area-inset-bottom))]"}`}>
          {footer}
        </footer>
      ) : null}
      {tabs}
    </div>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <h1 className="text-balance text-[34px] font-bold leading-[1.12] tracking-tight">{children}</h1>;
}

export function Text({ children }: { children: ReactNode }) {
  return <p className="text-[19px] leading-snug">{children}</p>;
}

export function Small({ children, alert }: { children: ReactNode; alert?: boolean }) {
  return (
    <p role={alert ? "alert" : undefined} className={`text-[15px] leading-snug ${alert ? "text-[#c24700]" : "text-muted-foreground"}`}>
      {children}
    </p>
  );
}

export function BlackButton({ children, onPress, disabled }: { children: ReactNode; onPress: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      className="flex min-h-[60px] w-full items-center justify-center rounded-2xl bg-foreground px-5 text-center text-[19px] font-semibold text-background disabled:opacity-35"
      disabled={disabled}
      onClick={onPress}
    >
      {children}
    </button>
  );
}

export function QuietButton({ children, onPress }: { children: ReactNode; onPress: () => void }) {
  return (
    <button type="button" className="min-h-[48px] px-4 text-[19px] text-muted-foreground" onClick={onPress}>
      {children}
    </button>
  );
}

/** The black button that opens the phone's camera or its videos. `asks` runs
 *  first: true means another screen opened instead (the consent screen). */
export function VideoButton({ children, onPick, asks, disabled }: {
  children: ReactNode;
  onPick: (file: File) => void;
  asks?: () => boolean;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  return (
    <>
      <BlackButton disabled={disabled} onPress={() => { if (!asks?.()) input.current?.click(); }}>{children}</BlackButton>
      <input
        ref={input}
        type="file"
        accept="video/*"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onPick(file);
        }}
      />
    </>
  );
}

const BACK = "-ml-1 flex min-h-[44px] items-center gap-1 text-[19px]";

function BackArrow() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className={BACK}><BackArrow />{children}</Link>;
}

/** Back from a step on the same page. */
export function BackButton({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return <button type="button" className={BACK} onClick={onPress}><BackArrow />{children}</button>;
}

export function Field({ label, value, onChange, onEnter, maxLength }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  maxLength: number;
}) {
  return (
    <input
      aria-label={label}
      value={value}
      maxLength={maxLength}
      autoFocus
      autoComplete="off"
      enterKeyHint="done"
      className="h-[60px] w-full rounded-2xl bg-muted px-4 text-[19px] outline-none focus:ring-2 focus:ring-foreground"
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => { if (event.key === "Enter") onEnter(); }}
    />
  );
}

/** One row of a list where the coach picks one. */
export function Choice({ picked, onPick, title, small }: { picked: boolean; onPick: () => void; title: string; small?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={picked}
      className={`flex min-h-[60px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left ${picked ? "border-foreground" : "border-transparent bg-muted"}`}
      onClick={onPick}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[19px] leading-snug">{title}</span>
        {small ? <span className="block text-[15px] text-muted-foreground">{small}</span> : null}
      </span>
      <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${picked ? "border-foreground bg-foreground" : "border-muted-foreground/40"}`}>
        {picked ? <span className="h-2 w-2 rounded-full bg-background" /> : null}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ sound -- */

/** The one sound playing now, on any screen: starting another stops it. */
let playing: HTMLAudioElement | null = null;

function share(audio: HTMLAudioElement): number {
  return Number.isFinite(audio.duration) && audio.duration > 0 ? audio.currentTime / audio.duration : 0;
}

/** One recording: tap to play, tap to pause. `onBroken` runs when the link no
 *  longer plays (it ends after a few hours). */
export function Sound({ label, src, onBroken }: { label: string; src: string | null; onBroken?: () => void }) {
  const element = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);
  const [done, setDone] = useState(0);

  useEffect(() => () => { element.current?.pause(); }, []);

  function press() {
    const audio = element.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (playing && playing !== audio) playing.pause();
    playing = audio;
    void audio.play()?.catch(() => setOn(false));
  }

  if (!src) return null;
  return (
    <button type="button" aria-label={label} aria-pressed={on} className="flex min-h-[64px] w-full items-center gap-4 rounded-2xl bg-muted px-4 text-left" onClick={press}>
      <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          {on ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="text-[19px] leading-none">{label}</span>
        <span aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-foreground/15">
          <span className="block h-full rounded-full bg-foreground" style={{ width: `${Math.round(done * 100)}%` }} />
        </span>
      </span>
      <audio
        ref={element}
        src={src}
        preload="none"
        onPlay={() => setOn(true)}
        onPause={() => setOn(false)}
        onEnded={() => { setOn(false); setDone(0); }}
        onTimeUpdate={(event) => setDone(share(event.currentTarget))}
        onError={onBroken}
      />
    </button>
  );
}

/** A link that broke is asked for again at most this often. */
const NEW_LINK_MS = 30_000;

/** A coach's video. `onBroken` runs when the link no longer plays: it ended,
 *  or the coach has just changed the video. */
export function Film({ src, label, onBroken }: { src: string; label: string; onBroken?: () => void }) {
  const asked = useRef(0);
  function broken() {
    if (Date.now() - asked.current < NEW_LINK_MS) return;
    asked.current = Date.now();
    onBroken?.();
  }
  return (
    <video key={src} aria-label={label} controls playsInline preload="metadata" src={src} onError={broken} className="max-h-[56vh] w-full rounded-2xl bg-black" />
  );
}

/** Before and after, or the one take there is. */
export function Takes({ before, take, words, onBroken }: {
  before: { url: string | null } | null;
  take: { url: string | null } | null;
  words: { before: string; after: string; only: string };
  onBroken?: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {before ? <Sound label={words.before} src={before.url} onBroken={onBroken} /> : null}
      {take ? <Sound label={before ? words.after : words.only} src={take.url} onBroken={onBroken} /> : null}
    </div>
  );
}

/* ------------------------------------------------------------ telling them -- */

/** Open the phone's share sheet with a line and a link; where there is none,
 *  copy both. True when they were copied, so the button can say so. */
export async function shareOrCopy(text: string, path: string): Promise<boolean> {
  const url = `${window.location.origin}${path}`;
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text, url });
    } catch {
      /* closed without sharing */
    }
    return false;
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return true;
  } catch {
    return false;
  }
}

/** A button's label, or "Copied" for a moment after it copied something. */
export function useShare(text: string, path: string): [boolean, () => void] {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return [copied, () => { void shareOrCopy(text, path).then(setCopied); }];
}

/** Read again when the person comes back to the page. */
export function useOnReturn(read: () => void) {
  const latest = useRef(read);
  latest.current = read;
  useEffect(() => {
    const back = () => { if (document.visibilityState === "visible") latest.current(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);
}
