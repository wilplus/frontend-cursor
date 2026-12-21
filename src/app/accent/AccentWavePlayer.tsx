"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  The wave players /accent had when it was last live. The landing and       */
/*  /example-drill keep their own players. Bars are a stable silhouette from  */
/*  the seed, not the audio envelope. Timers stay in the markup so the drill  */
/*  can hide them, as it did before.                                          */
/* -------------------------------------------------------------------------- */

const BAR_COUNT = 44;

let current: HTMLMediaElement | null = null;

function claimPlayback(element: HTMLMediaElement): void {
  if (current && current !== element && !current.paused) {
    try {
      current.pause();
    } catch {
      // A detached element can refuse; it is not playing anything we hear.
    }
  }
  current = element;
}

function releasePlayback(element: HTMLMediaElement | null): void {
  if (element && current === element) current = null;
}

/** FNV-1a then xorshift — same pattern per id, everywhere, forever. */
function barsFor(seed: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const out: number[] = [];
  for (let i = 0; i < BAR_COUNT; i += 1) {
    hash ^= hash << 13;
    hash >>>= 0;
    hash ^= hash >> 17;
    hash ^= hash << 5;
    hash >>>= 0;
    const t = i / (BAR_COUNT - 1);
    const envelope = 0.45 + 0.55 * Math.sin(Math.PI * Math.pow(t, 0.85));
    out.push(Math.max(3, Math.round((6 + ((hash % 1000) / 1000) * 26) * envelope)));
  }
  return out;
}

function clock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60);
  return `${mins}:${String(whole % 60).padStart(2, "0")}`;
}

function PlayButton({
  playing,
  label,
  me,
  onClick,
}: {
  playing: boolean;
  label: string;
  me: boolean;
  onClick: () => void;
}) {
  const Icon = playing ? Pause : Play;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={playing ? `Pause ${label}` : `Play ${label}`}
      aria-pressed={playing}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105",
        me ? "h-[42px] w-[42px] bg-white text-primary" : "h-8 w-8 bg-foreground text-background",
      )}
    >
      <Icon className={cn("fill-current", me ? "h-4 w-4" : "h-3 w-3")} aria-hidden />
    </button>
  );
}

function WaveBars({ bars, litBars, me }: { bars: number[]; litBars: number; me: boolean }) {
  const litClass = me ? "bg-white" : "bg-foreground/90";
  const restClass = me ? "bg-white/45" : "bg-foreground/20";
  return (
    <span
      className={cn("flex min-w-0 flex-1 items-center gap-[2px]", me ? "h-[30px]" : "h-[22px]")}
      aria-hidden
    >
      {bars.map((height, index) => (
        <span
          key={index}
          style={{ height: `${me ? height : Math.round(height * 0.65)}px` }}
          className={cn(
            "min-w-px flex-1 rounded-[2px] transition-colors duration-75",
            index < litBars ? litClass : restClass,
          )}
        />
      ))}
    </span>
  );
}

function WaveClip({
  seed,
  src,
  label,
  look,
}: {
  seed: string;
  src: string;
  label: string;
  look: "bare" | "me";
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const bars = useMemo(() => barsFor(seed), [seed]);
  const me = look === "me";

  useEffect(() => {
    setDuration(0);
    setElapsed(0);
    setPlaying(false);
    const el = audioRef.current;
    return () => releasePlayback(el);
  }, [src]);

  const readClock = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    if (Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
    setElapsed(Math.max(0, el.currentTime));
  }, []);

  const toggle = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) el.pause();
    else void el.play().catch(() => setPlaying(false));
  }, [playing]);

  const fraction = duration > 0 ? Math.min(1, elapsed / duration) : 0;

  return (
    <div className="flex min-w-0 items-center gap-3">
      <PlayButton playing={playing} label={label} me={me} onClick={toggle} />
      <WaveBars bars={bars} litBars={Math.round(fraction * bars.length)} me={me} />
      <span
        className={cn(
          "shrink-0 tabular-nums",
          me ? "text-[12.5px] text-white/85" : "text-[10.5px] text-muted-foreground",
        )}
      >
        {duration > 0 ? clock(duration - elapsed) : "—"}
      </span>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        className="hidden"
        onLoadedMetadata={readClock}
        onDurationChange={readClock}
        onPlay={(event) => {
          claimPlayback(event.currentTarget);
          setPlaying(true);
          readClock();
        }}
        onPause={(event) => {
          releasePlayback(event.currentTarget);
          setPlaying(false);
        }}
        onTimeUpdate={readClock}
        onEnded={() => {
          const el = audioRef.current;
          if (el) el.currentTime = 0;
          setPlaying(false);
          setElapsed(0);
        }}
      />
    </div>
  );
}

/** The flat voice: the bare grey player. */
export function AccentBarePlayer({ seed, src, label }: { seed: string; src: string; label: string }) {
  return (
    <div data-walk-player>
      <WaveClip seed={seed} src={src} label={label} look="bare" />
    </div>
  );
}

/** The AI voice: the orange bubble, white play button and white bars. */
export function AccentMePlayer({ seed, src, label }: { seed: string; src: string; label: string }) {
  return (
    <div
      data-walk-player
      data-walk-me="true"
      data-row="me"
      data-bubble=""
      className="ml-auto flex w-[90%] flex-col gap-2 rounded-[22px] bg-primary px-[17px] py-[13px] text-primary-foreground"
    >
      <WaveClip seed={seed} src={src} label={label} look="me" />
    </div>
  );
}
