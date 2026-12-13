"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { claimPlayback, releasePlayback } from "@/lib/media/exclusivePlayback";
import type { PracticeMoment } from "@/services/api/practice";

export type Active = { source: string; at: number; only?: string };
export type Playback = {
  url: string | null;
  failed: () => void;
  beforePlay?: (clip: PracticeMoment, source: string) => Promise<boolean> | void;
  position?: (source: string, value: Active | null) => void;
};

export function ClipButton({ playback, clip, source, children, only, label, describedBy }: {
  playback: Playback; clip: PracticeMoment; source: string; children?: ReactNode; only?: string; label?: string;
  describedBy?: string;
}) {
  const { url, position, failed } = playback;
  const { startMs, endMs } = clip;
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    setPlaying(false);
    return () => {
      window.clearTimeout(timer.current);
      const element = audio.current;
      if (element) {
        element.onplaying = element.ontimeupdate = element.onpause = element.onended = element.onerror = null;
        element.pause();
        releasePlayback(element);
        audio.current = null;
        position?.(source, null);
      }
    };
  }, [url, startMs, endMs, position, source]);

  async function toggle() {
    if (!url) return;
    if (playing) { audio.current?.pause(); return; }
    const check = playback.beforePlay?.(clip, source);
    if (check && !await check) return;
    const element = audio.current ?? new Audio(url);
    audio.current = element;
    function done() {
      window.clearTimeout(timer.current);
      releasePlayback(element);
      position?.(source, null);
      setPlaying(false);
    }
    function checkEnd() {
      window.clearTimeout(timer.current);
      const at = element.currentTime * 1000;
      const left = endMs - at;
      if (left <= 0) { element.pause(); element.currentTime = startMs / 1000; done(); }
      else if (!element.paused) {
        position?.(source, { source, at, only });
        timer.current = window.setTimeout(checkEnd, Math.max(10, Math.min(80, left)));
      }
    }
    function error() {
      if (audio.current !== element) return;
      done();
      failed();
    }
    element.onpause = element.onended = done;
    element.onerror = error;
    element.onplaying = element.ontimeupdate = checkEnd;
    if (only || element.currentTime < startMs / 1000 || element.currentTime >= endMs / 1000) {
      element.currentTime = startMs / 1000;
    }
    claimPlayback(element);
    setPlaying(true);
    void element.play().catch(reason => { if (reason?.name !== "AbortError") error(); });
  }
  const action = playing ? "Pause" : "Play";
  const Icon = playing ? Pause : Play;
  return <button type="button" onClick={toggle} disabled={!url} aria-pressed={playing}
    aria-label={label ? action + " " + label : action} aria-describedby={describedBy}
    className={cn("inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
      only ? "min-w-0 max-w-full shrink rounded-bl-md border border-border px-2 py-1 text-left text-muted-foreground hover:border-primary"
        : "justify-center min-w-11")}>
    <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border",
      (playing || only) && "border-transparent bg-foreground text-background", only && "size-7")}>
      <Icon aria-hidden className="size-3.5 fill-current" />
    </span>
    {children}
  </button>;
}
