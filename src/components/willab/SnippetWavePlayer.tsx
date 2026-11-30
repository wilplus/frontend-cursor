"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { claimPlayback, releasePlayback } from "@/lib/media/exclusivePlayback";
import { useRecoverableSrc } from "@/lib/media/mediaRefresh";

/* -------------------------------------------------------------------------- */
/*  SnippetWavePlayer — the Voice Album's clip player.                         */
/*                                                                            */
/*  The Album stopped showing the fragment's transcript (founder 2026-09-18:   */
/*  "don't display the transcript of the fragment just the playback"), which   */
/*  left two moments in a list looking identical. The waveform is what tells    */
/*  them apart now, so it is drawn per clip rather than decorative: the bar     */
/*  heights come from a deterministic hash of the moment key, so one moment      */
/*  keeps the same silhouette across reloads, devices and re-renders.           */
/*                                                                            */
/*  It is NOT the real envelope of the audio — we do not decode the file to     */
/*  draw it, and it must never be read as one. It is a stable visual name.      */
/*                                                                            */
/*  Clamping is MediaPlayer's, because the audio behind a snippet is usually    */
/*  a concatenated take: seek to startOffsetMs on load and on play, and pause   */
/*  + rewind at the slice end so a press of play replays only this moment.      */
/* -------------------------------------------------------------------------- */

const BAR_COUNT = 44;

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
    // Speech starts and ends quieter than its middle; the envelope keeps the
    // shapes reading as voice rather than as noise.
    const envelope = 0.45 + 0.55 * Math.sin(Math.PI * Math.pow(t, 0.85));
    out.push(Math.max(3, Math.round((6 + ((hash % 1000) / 1000) * 26) * envelope)));
  }
  return out;
}

/** `count` bars taken evenly from the 44, first and last kept; all of them
 *  when no count, or one not smaller, is asked for. */
function sampled(all: number[], count?: number): number[] {
  if (!count || count < 2 || count >= all.length) return all;
  return Array.from({ length: count }, (_, i) => all[Math.round((i * (all.length - 1)) / (count - 1))]);
}

function clock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60);
  return `${mins}:${String(whole % 60).padStart(2, "0")}`;
}

function useDownloadedAudio(src: string | null, audioRef: RefObject<HTMLAudioElement | null>) {
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "retry">("idle");
  const request = useRef<AbortController | null>(null);
  const blobUrl = useRef<string | null>(null);
  useEffect(() => {
    const el = audioRef.current;
    setStatus("idle");
    return () => {
      request.current?.abort();
      request.current = null;
      if (blobUrl.current) {
        URL.revokeObjectURL(blobUrl.current);
        blobUrl.current = null;
        el?.removeAttribute("src");
      }
    };
  }, [src, audioRef]);

  const load = useCallback(async (el: HTMLAudioElement) => {
    if (!src || blobUrl.current) return true;
    if (request.current) return false;
    const controller = new AbortController();
    request.current = controller;
    setStatus("loading");
    try {
      const response = await fetch(src, { signal: controller.signal, cache: "no-store" });
      if (!response.ok || !response.headers.get("content-type")?.startsWith("audio/mpeg")) {
        throw new Error("Audio unavailable");
      }
      const audio = await response.blob();
      if (controller.signal.aborted) return false;
      if (!audio.size) throw new Error("Empty audio");
      blobUrl.current = URL.createObjectURL(audio);
      el.src = blobUrl.current;
      setStatus("ready");
      return true;
    } catch {
      if (!controller.signal.aborted) setStatus("retry");
      return false;
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [src]);
  return { status, load };
}

type DownloadCopy = { loading: string; retry: string };

function playerTime(remaining: number, disabled: boolean, errored: boolean,
  status: ReturnType<typeof useDownloadedAudio>["status"], copy?: DownloadCopy) {
  if (copy && (status === "loading" || status === "retry")) return <span role="status">{copy[status]}</span>;
  if (errored) return "unavailable";
  if (disabled || (copy && status === "idle")) return "—";
  return clock(remaining);
}

function waveformColors(tone: "accent" | "ink" | "me") {
  if (tone === "me") return ["bg-white", "bg-white/45"];
  if (tone === "ink") return ["bg-foreground/90", "bg-foreground/20"];
  return ["bg-primary", "bg-border"];
}

export default function SnippetWavePlayer({
  seed,
  src: rawSrc,
  startOffsetMs = 0,
  durationMs,
  size = "default",
  tone = "accent",
  label,
  onError,
  onPlayError,
  barCount,
  downloadOnPlay,
}: {
  /** Stable identity for the waveform — the moment key, or an attempt id. */
  seed: string;
  src: string | null;
  startOffsetMs?: number | null;
  durationMs?: number | null;
  size?: "default" | "compact";
  /** "ink" draws the Feedback walk's one player (founder lock 2026-10-06:
   *  orange marks only new words), so the played part fills black rather
   *  than orange. "me" is the speaker's orange bubble in the lens (founder
   *  lock 2026-10-12, prototype v31 `.lb.me .play`): a white round play
   *  button with an orange triangle, white bars at .45 and 1, the time in
   *  white. Every other caller keeps the default. */
  tone?: "accent" | "ink" | "me";
  /** Accessible name; the visual has no text of its own. */
  label: string;
  /** Told when the <audio> errors (an expired signed link, a 404), as
   *  MediaPlayer's is. A fresh link from the host is asked for on its own
   *  (useRecoverableSrc); this is for a host that manages its own. */
  onError?: () => void;
  /** The AI voice's signed link can reject from play() before media emits
   *  an error; route that rejection through the same recoverable path. */
  onPlayError?: () => void;
  /** Fewer bars for a narrow player (the walk's chip, backend N440): the
   *  same silhouette, its 44 bars sampled evenly, and the row clipped to
   *  its own width so a bar never runs under the time. */
  barCount?: number;
  /** Fetch a generated sample once and replay it from memory. Native media
   *  range probes can otherwise request a fresh generation in WebKit. */
  downloadOnPlay?: DownloadCopy;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [mediaDuration, setMediaDuration] = useState(0);
  const { src, errored, recovering, handleError, handleLoaded } =
    useRecoverableSrc(rawSrc, onError);
  const { status, load } = useDownloadedAudio(downloadOnPlay ? src : null, audioRef);

  const bars = useMemo(() => sampled(barsFor(seed), barCount), [seed, barCount]);
  const seekSec = (startOffsetMs ?? 0) / 1000;
  const clipDuration =
    typeof durationMs === "number" && durationMs > 0 ? durationMs / 1000 : mediaDuration;
  const clipEndSec = seekSec + clipDuration;
  const disabled = !src || errored || recovering || status === "loading";

  // A new src is a new clip: not playing, back at its start.
  useEffect(() => {
    setMediaDuration(0);
    setElapsed(0);
    setPlaying(false);
  }, [src]);

  useEffect(() => {
    const el = audioRef.current;
    return () => releasePlayback(el);
  }, [src]);

  const handleLoadedMetadata = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    handleLoaded();
    if (!(typeof durationMs === "number" && durationMs > 0)) {
      setMediaDuration(Number.isFinite(el.duration) ? el.duration : 0);
    }
    if (seekSec > 0) el.currentTime = seekSec;
  }, [durationMs, handleLoaded, seekSec]);

  const handleTimeUpdate = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    if (clipDuration > 0 && el.currentTime >= clipEndSec) {
      el.pause();
      el.currentTime = seekSec;
      setPlaying(false);
      setElapsed(0);
      return;
    }
    setElapsed(Math.max(0, el.currentTime - seekSec));
  }, [clipDuration, clipEndSec, seekSec]);

  const toggle = useCallback(async () => {
    const el = audioRef.current;
    if (!el || disabled) return;
    if (playing) {
      el.pause();
      return;
    }
    if (downloadOnPlay && !await load(el)) return;
    if (el.currentTime < seekSec || (clipDuration > 0 && el.currentTime >= clipEndSec)) {
      el.currentTime = seekSec;
    }
    void el.play().catch(() => {
      setPlaying(false);
      if (onPlayError) handleError();
    });
  }, [clipDuration, clipEndSec, disabled, downloadOnPlay, handleError, load, onPlayError, playing, seekSec]);

  const fraction = clipDuration > 0 ? Math.min(1, elapsed / clipDuration) : 0;
  const litBars = Math.round(fraction * bars.length);
  const Icon = playing ? Pause : Play;
  const compact = size === "compact";
  const me = tone === "me";
  const [litClass, restClass] = waveformColors(tone);

  return (
    <div className="flex min-w-0 items-center gap-3">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        aria-label={playing ? `Pause ${label}` : `Play ${label}`}
        aria-pressed={playing}
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full transition-transform",
          me ? "bg-white text-primary" : "bg-foreground text-background",
          compact ? "h-8 w-8" : "h-[42px] w-[42px]",
          disabled ? "cursor-not-allowed opacity-50" : "hover:scale-105"
        )}
      >
        <Icon className={cn("fill-current", compact ? "h-3 w-3" : "h-4 w-4")} aria-hidden />
      </button>

      <span
        className={cn(
          "flex min-w-0 flex-1 items-center gap-[2px]",
          compact ? "h-[22px]" : me ? "h-[30px]" : "h-[34px]",
          barCount && "overflow-x-clip",
        )}
        aria-hidden
      >
        {bars.map((height, index) => (
          <span
            key={index}
            style={{ height: `${compact ? Math.round(height * 0.65) : height}px` }}
            className={cn(
              "min-w-px flex-1 rounded-[2px] transition-colors duration-75",
              index < litBars ? litClass : restClass
            )}
          />
        ))}
      </span>

      <span
        className={cn(
          "shrink-0 tabular-nums",
          me ? "text-[12.5px] text-white/85" : "text-muted-foreground",
          !me && (compact ? "text-[10.5px]" : "text-[11px]")
        )}
      >
        {playerTime(clipDuration - elapsed, disabled, errored, status, downloadOnPlay)}
      </span>

      {src ? (
        <audio
          ref={audioRef}
          src={downloadOnPlay ? undefined : src}
          preload={downloadOnPlay ? "none" : "metadata"}
          className="hidden"
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={(event) => {
            claimPlayback(event.currentTarget);
            setPlaying(true);
          }}
          onPause={(event) => {
            releasePlayback(event.currentTarget);
            setPlaying(false);
          }}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => {
            const el = audioRef.current;
            if (el) el.currentTime = seekSec;
            setPlaying(false);
            setElapsed(0);
          }}
          onError={() => {
            setPlaying(false);
            handleError();
          }}
        />
      ) : null}
    </div>
  );
}
