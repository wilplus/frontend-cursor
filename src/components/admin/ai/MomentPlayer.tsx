import { useRef, type PointerEvent } from "react";
import { Loader2, Pause, Play } from "lucide-react";
import type { useMomentAudio } from "./useMomentAudio";
import { fragmentStamp, trimFragment, type FragmentRange } from "./momentReview";

const INK = "#151515";
const BAR = "#BBB8B4";
const LINE = "#DAD8D5";
const ORANGE = "#CE5B2D";

type Drag = { x: number; at: number; handle?: "start" | "end"; moved: boolean };

export function MomentPlayer({ player, duration, range, onRange, marked, highlights = [], onSeek, onSelect, fragmentPlaying }: {
  player: ReturnType<typeof useMomentAudio>;
  duration: number;
  range: FragmentRange;
  onRange?: (range: FragmentRange) => void;
  marked: boolean;
  highlights?: FragmentRange[];
  onSeek?: (position: number) => void;
  onSelect?: (range: FragmentRange) => void;
  fragmentPlaying?: boolean;
}) {
  const drag = useRef<Drag | null>(null);
  const { position, status, play, stop, bars } = player;
  const active = !fragmentPlaying && (status === "playing" || status === "loading");
  const selecting = marked || range.from > 0 || range.to < duration;
  const heights = bars.length ? bars : Array<number>(64).fill(3);

  function timeAt(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const seconds = (event.clientX - left) / width * duration;
    return Math.max(0, Math.min(duration, Math.round(seconds * 20) / 20));
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const at = timeAt(event);
    const startDistance = Math.abs(at - range.from);
    const endDistance = Math.abs(at - range.to);
    const nearHandle = Math.min(startDistance, endDistance) * event.currentTarget.clientWidth / duration <= 12;
    const gesture: Drag = { x: event.clientX, at, moved: false };
    if (onRange && selecting && nearHandle) {
      gesture.handle = startDistance < endDistance ? "start" : "end";
    }
    drag.current = gesture;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (!gesture || !event.isPrimary || !onRange) return;
    if (!gesture.moved && Math.abs(event.clientX - gesture.x) < 3) return;
    gesture.moved = true;
    const at = timeAt(event);
    stop();
    if (gesture.handle) {
      onRange(trimFragment(gesture.handle, at, range, duration));
    } else {
      const from = Math.min(gesture.at, at, duration - 0.2);
      onRange({ from, to: Math.min(duration, Math.max(at, gesture.at, from + 0.2)) });
    }
  }

  function seek(at: number) {
    // A tap outside the orange fragment plays the surrounding moment.
    const from = Math.max(0, Math.min(at, duration - 0.05));
    onSeek?.(from);
    void play(from, from >= range.from && from < range.to ? range.to : duration);
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || !drag.current) return;
    if (onSelect && Math.abs(event.clientX - drag.current.x) >= 3) {
      const at = timeAt(event);
      const from = Math.min(drag.current.at, at, duration - 0.2);
      stop();
      onSelect({ from, to: Math.min(duration, Math.max(at, drag.current.at, from + 0.2)) });
      drag.current = null;
      return;
    }
    move(event);
    if (!drag.current.moved) seek(timeAt(event));
    drag.current = null;
  }

  return (
    <>
      <div className="mt-6 flex h-16 items-center gap-3 rounded-full border bg-white pl-2 pr-5" style={{ borderColor: LINE }}>
        <button
          type="button"
          aria-label={active ? "Pause" : "Play"}
          onClick={() => active ? stop(position) : seek(fragmentPlaying ? range.from : position ?? range.from)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
          style={{ background: INK }}
        >
          {active && status === "loading" ? <Loader2 className="animate-spin" size={18} /> :
            active ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
        </button>
        <div
          className="relative flex h-11 min-w-0 flex-1 touch-none select-none items-center justify-around rounded focus-within:ring-2 focus-within:ring-orange-500"
          style={{ cursor: onRange || onSelect ? "crosshair" : "pointer" }}
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={() => { drag.current = null; }}
        >
          {heights.map((height, i) => {
            const at = (i + 0.5) / heights.length * duration;
            const inside = at >= range.from && at <= range.to;
            const highlighted = highlights.some((part) => at >= part.from && at <= part.to);
            const played = inside && position !== null && at <= position;
            return <span key={i} aria-hidden className="pointer-events-none w-[1%] max-w-1 rounded-full"
              style={{ height, background: played ? INK : highlighted || (inside && selecting) ? ORANGE : BAR }} />;
          })}
          <input
            type="range" min={range.from} max={range.to} step={0.05}
            aria-label="Seek" value={position ?? range.from}
            className="pointer-events-none absolute inset-0 w-full opacity-0"
            onChange={(event) => seek(Number(event.target.value))}
          />
          {position !== null && (
            <span aria-hidden className="pointer-events-none absolute h-9 w-0.5 -translate-x-1/2 rounded bg-black"
              style={{ left: `${position / duration * 100}%` }} />
          )}
          {selecting && onRange && (["start", "end"] as const).map((handle) => {
            const value = handle === "start" ? range.from : range.to;
            return (
              <span key={handle}
                className="absolute h-10 w-3 -translate-x-1/2 cursor-ew-resize rounded border-2 border-white focus-within:ring-2 focus-within:ring-black"
                style={{ background: ORANGE, left: `${value / duration * 100}%` }}
              >
                <input
                  type="range" min={0} max={duration} step={0.05} value={value}
                  data-start={handle === "start" || undefined}
                  data-end={handle === "end" || undefined}
                  aria-label={`Fragment ${handle}`}
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
                  onChange={(event) => {
                    stop();
                    onRange(trimFragment(handle, Number(event.target.value), range, duration));
                  }}
                />
              </span>
            );
          })}
        </div>
      </div>
      {selecting && onRange && (
        <p className="m-0 mt-3 text-center text-[15px] tabular-nums" style={{ color: INK }}>
          {fragmentStamp(range.from)}–{fragmentStamp(range.to)}
        </p>
      )}
      {status === "error" && <p role="alert" className="mt-2 text-sm">Audio unavailable. Press Play to retry.</p>}
    </>
  );
}
