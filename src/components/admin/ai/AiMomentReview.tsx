"use client";

import { useEffect, useRef, useState } from "react";
import {
  REVIEW_LABELS,
  REVIEW_MOMENT,
  fragmentStamp,
  trimFragment,
  type FragmentRange,
  type ReviewLabel,
} from "./momentReview";

/* -------------------------------------------------------------------------- */
/*  The AI review (founder 2026-12-10).                                         */
/*                                                                            */
/*  Trembling?  — hear the moment, Yes opens the fragment.                     */
/*  Fragment    — two handles choose the slice, then Confirm fragment.         */
/*  Label       — breath/pause, hard word, searching, then Confirm label.      */
/*  Rewrite     — Will's line for that cause. Hard word starts at none.        */
/*                Edited shows once the line changes. Confirm rewrite moves on.*/
/* -------------------------------------------------------------------------- */

const ORANGE = "#CE5B2D";
const INK = "#151515";
const LINE = "#DAD8D5";
const BAR = "#BBB8B4";
const PEACH = "#FBECE3";
const MUTED = "#8A8682";

const BARS = [
  12, 18, 24, 20, 14, 8, 3, 3, 3, 3,
  10, 18, 26, 22, 16, 10, 6, 3, 3, 3,
  14, 22, 28, 24, 18, 12, 8, 3, 3, 3, 3,
  12, 20, 26, 18, 12, 8, 3, 3, 3,
];

type View = "question" | "fragment" | "label" | "rewrite";

const STEP: Record<View, number> = { question: 0, fragment: 1, label: 2, rewrite: 3 };

function rewriteStart(label: ReviewLabel) {
  return label === "hard word" ? "none" : "";
}

function Steps({ view }: { view: View }) {
  const current = STEP[view];
  return (
    <div className="flex gap-2.5" aria-hidden>
      {[0, 1, 2, 3].map((step) => (
        <span
          key={step}
          className="h-[3px] flex-1 rounded-full"
          style={{ background: step < current ? INK : step === current ? ORANGE : LINE }}
        />
      ))}
    </div>
  );
}

function PlayGlyph() {
  return (
    <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden>
      <path d="M1.6 1.1v13.8L12.8 8 1.6 1.1Z" fill="white" />
    </svg>
  );
}

function Wave({ range, marked }: { range: FragmentRange; marked: boolean }) {
  return (
    <div className="relative h-8 min-w-0 flex-1" aria-hidden>
      {BARS.map((height, index) => {
        const at = ((index + 0.5) / BARS.length) * REVIEW_MOMENT.duration;
        const inside = marked && at >= range.from && at <= range.to;
        const dot = height <= 4;
        return (
          <span
            key={index}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: `${((index + 0.5) / BARS.length) * 100}%`,
              width: dot ? 3 : 4,
              height: dot ? 3 : height,
              background: inside ? ORANGE : BAR,
            }}
          />
        );
      })}
      {marked ? (
        <>
          <span className="pointer-events-none absolute top-1/2 z-[1] w-2 -translate-x-1/2 -translate-y-1/2 rounded-[3px]" style={{ left: `${(range.from / REVIEW_MOMENT.duration) * 100}%`, height: 30, background: ORANGE }} />
          <span className="pointer-events-none absolute top-1/2 z-[1] w-2 -translate-x-1/2 -translate-y-1/2 rounded-[3px]" style={{ left: `${(range.to / REVIEW_MOMENT.duration) * 100}%`, height: 30, background: ORANGE }} />
        </>
      ) : null}
    </div>
  );
}

export default function AiMomentReview(props: {
  /** Which clip and moment this screen is playing. */
  caption?: string;
  /** Confirm rewrite. The list then opens the next moment of this recording. */
  onLabeled?: (label: ReviewLabel) => void;
}) {
  const { caption, onLabeled } = props ?? {};
  const [view, setView] = useState<View>("question");
  const [range, setRange] = useState<FragmentRange>({ from: REVIEW_MOMENT.start, to: REVIEW_MOMENT.end });
  const [label, setLabel] = useState<ReviewLabel>("searching");
  const [draft, setDraft] = useState("");
  const saving = useRef(false);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const buffer = useRef<AudioBuffer | null>(null);
  const context = useRef<AudioContext | null>(null);

  const stopPlayback = () => {
    const playing = source.current;
    source.current = null;
    if (!playing) return;
    try {
      playing.stop();
    } catch {
      /* already ended */
    }
  };

  useEffect(() => stopPlayback, []);

  const play = async (from: number, to: number) => {
    const Audio = window.AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) return;
    if (!context.current) context.current = new Audio();
    if (context.current.state === "suspended") await context.current.resume();
    if (!buffer.current) {
      const rate = context.current.sampleRate;
      const length = Math.floor(rate * REVIEW_MOMENT.duration);
      const made = context.current.createBuffer(1, length, rate);
      const data = made.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.06;
      buffer.current = made;
    }
    stopPlayback();
    const node = context.current.createBufferSource();
    node.buffer = buffer.current;
    node.connect(context.current.destination);
    source.current = node;
    const playbackEnd = Math.min(to, buffer.current.duration);
    const offset = Math.max(0, Math.min(from, playbackEnd));
    node.start(0, offset, Math.max(0.05, playbackEnd - offset));
    node.onended = () => {
      if (source.current === node) source.current = null;
    };
  };

  const trim = (handle: "start" | "end", value: string) => {
    if (saving.current) return;
    stopPlayback();
    setRange((current) => trimFragment(handle, Number(value), current, REVIEW_MOMENT.duration));
  };

  const confirmFragment = () => {
    saving.current = true;
    stopPlayback();
    setView("label");
    saving.current = false;
  };

  const confirmLabel = () => {
    stopPlayback();
    setDraft(rewriteStart(label));
    setView("rewrite");
  };

  const confirmRewrite = () => {
    stopPlayback();
    onLabeled?.(label);
  };

  const edited = view === "rewrite" && draft.trim() !== "" && draft.trim() !== rewriteStart(label);

  return (
    <main className="mx-auto w-full max-w-[640px] px-6 pb-16 pt-8">
      <style>{`
        .ai-fragment-range { position: absolute; inset: 0; width: 100%; margin: 0; background: transparent; pointer-events: none; appearance: none; -webkit-appearance: none; }
        .ai-fragment-range::-webkit-slider-runnable-track { height: 32px; background: transparent; }
        .ai-fragment-range::-webkit-slider-thumb { pointer-events: auto; -webkit-appearance: none; width: 16px; height: 32px; margin-top: 0; border: 0; border-radius: 3px; background: transparent; cursor: ew-resize; }
        .ai-fragment-range::-moz-range-track { height: 32px; background: transparent; border: 0; }
        .ai-fragment-range::-moz-range-thumb { pointer-events: auto; width: 16px; height: 32px; border: 0; border-radius: 3px; background: transparent; cursor: ew-resize; }
      `}</style>
      <Steps view={view} />
      {caption ? (
        <p className="m-0 mt-6 text-sm" style={{ color: INK }}>{caption}</p>
      ) : null}

      {view === "question" ? (
        <section className="mt-8">
          <h1 className="m-0 flex items-center gap-3 text-[34px] font-semibold tracking-tight" style={{ color: INK }}>
            <span aria-hidden className="text-[32px] leading-none">😳</span>
            Trembling?
          </h1>
          <div className="mt-6 flex h-16 items-center gap-3 rounded-full border bg-white px-2" style={{ borderColor: LINE }}>
            <button
              type="button"
              aria-label="Play"
              onClick={() => void play(0, REVIEW_MOMENT.duration)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
              style={{ background: INK }}
            >
              <PlayGlyph />
            </button>
            <Wave range={range} marked={false} />
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setView("fragment")}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border bg-white text-[15px]"
              style={{ borderColor: LINE, color: INK }}
            >
              <span aria-hidden>😳</span> Yes
            </button>
            <button
              type="button"
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border bg-white text-[15px]"
              style={{ borderColor: LINE, color: INK }}
            >
              <span aria-hidden>😌</span> No
            </button>
            <button type="button" className="px-2 text-[15px]" style={{ color: INK }}>
              Skip
            </button>
          </div>
        </section>
      ) : null}

      {view === "fragment" ? (
        <section className="mt-8">
          <h1 className="m-0 text-[40px] font-semibold tracking-tight" style={{ color: INK }}>Fragment</h1>
          <div className="relative mt-6 flex h-16 items-center gap-3 rounded-full border bg-white px-2" style={{ borderColor: LINE }}>
            <button
              type="button"
              aria-label="Play"
              onClick={() => void play(range.from, range.to)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
              style={{ background: INK }}
            >
              <PlayGlyph />
            </button>
            <div className="relative min-w-0 flex-1">
              <Wave range={range} marked />
              <input
                className="ai-fragment-range"
                type="range"
                min={0}
                max={REVIEW_MOMENT.duration}
                step={0.05}
                value={range.from}
                data-start
                aria-label="Fragment start"
                onChange={(event) => trim("start", event.target.value)}
              />
              <input
                className="ai-fragment-range"
                type="range"
                min={0}
                max={REVIEW_MOMENT.duration}
                step={0.05}
                value={range.to}
                data-end
                aria-label="Fragment end"
                onChange={(event) => trim("end", event.target.value)}
              />
            </div>
          </div>
          <p className="m-0 mt-3 text-center text-[15px] tabular-nums" style={{ color: INK }}>
            {fragmentStamp(range.from)}–{fragmentStamp(range.to)}
          </p>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              data-confirm-fragment
              onClick={confirmFragment}
              className="h-12 rounded-full px-6 text-[15px] font-medium text-white"
              style={{ background: INK }}
            >
              Confirm fragment
            </button>
          </div>
        </section>
      ) : null}

      {view === "label" ? (
        <section className="mt-8">
          <h1 className="m-0 text-[40px] font-semibold tracking-tight" style={{ color: INK }}>Label</h1>
          <div className="mt-6 flex flex-wrap gap-3">
            {REVIEW_LABELS.map((item) => {
              const chosen = item === label;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => setLabel(item)}
                  className="h-12 rounded-full border px-5 text-[15px]"
                  style={{
                    borderColor: chosen ? ORANGE : LINE,
                    background: chosen ? PEACH : "white",
                    color: INK,
                  }}
                >
                  {item}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              data-confirm-label
              onClick={confirmLabel}
              className="h-12 rounded-full px-6 text-[15px] font-medium text-white"
              style={{ background: INK }}
            >
              Confirm label
            </button>
          </div>
        </section>
      ) : null}

      {view === "rewrite" ? (
        <section className="mt-8">
          <h1 className="m-0 text-[40px] font-semibold tracking-tight" style={{ color: INK }}>Rewrite</h1>
          <p className="m-0 mt-4">
            <span
              className="inline-flex h-12 items-center rounded-full border px-5 text-[15px]"
              style={{ borderColor: ORANGE, background: PEACH, color: INK }}
            >
              {label}
            </span>
          </p>
          <div className="mt-6 flex h-16 items-center gap-3 rounded-full border bg-white px-2" style={{ borderColor: LINE }}>
            <button
              type="button"
              aria-label="Play"
              onClick={() => void play(range.from, range.to)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
              style={{ background: INK }}
            >
              <PlayGlyph />
            </button>
            <Wave range={range} marked />
          </div>
          <label className="mt-6 block text-[15px]" style={{ color: INK }}>
            Will writes
            <textarea
              data-rewrite
              value={draft}
              rows={3}
              onChange={(event) => setDraft(event.target.value)}
              onFocus={(event) => {
                if (draft === "none") event.currentTarget.select();
              }}
              className="mt-2 w-full resize-none rounded-2xl border bg-white px-4 py-3 text-[15px] outline-none"
              style={{ borderColor: LINE, color: draft === "none" ? MUTED : INK }}
            />
          </label>
          {edited ? (
            <p className="m-0 mt-2 text-sm" style={{ color: MUTED }}>Edited</p>
          ) : null}
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              data-confirm-rewrite
              onClick={confirmRewrite}
              className="h-12 rounded-full px-6 text-[15px] font-medium text-white"
              style={{ background: INK }}
            >
              Confirm rewrite
            </button>
          </div>
        </section>
      ) : null}
    </main>
  );
}
