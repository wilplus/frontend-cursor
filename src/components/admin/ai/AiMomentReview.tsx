"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Loader2, Pause, Play } from "lucide-react";
import { useMomentAudio, type MomentClip } from "./useMomentAudio";
export type { MomentClip } from "./useMomentAudio";
import {
  REVIEW_LABELS,
  cardHeading,
  cardWasEdited,
  cardsAfterEasierWord,
  fragmentStamp,
  openingCards,
  trimFragment,
  type FragmentRange,
  type KeptPair,
  type ReviewedFragment,
  type ReviewLabel,
  type WriterCard,
} from "./momentReview";

/* -------------------------------------------------------------------------- */
/*  The AI review (founder 2026-12-10, N782).                                   */
/*                                                                            */
/*  Trembling?  — hear the moment, Yes opens the fragment.                     */
/*  Fragment    — two handles choose the slice, then Confirm fragment.         */
/*  Label       — pick a cause or can't tell. Confirm label saves it.      */
/*  Cards       — one writer card at a time. Next moves on. An edit is kept.   */
/* -------------------------------------------------------------------------- */

const ORANGE = "#CE5B2D";
const INK = "#151515";
const LINE = "#DAD8D5";
const BAR = "#BBB8B4";
const PEACH = "#FBECE3";
const MUTED = "#8A8682";
const PAUSE_MS = 400;

type View = "question" | "fragment" | "label" | "card";

const STEP: Record<View, number> = { question: 0, fragment: 1, label: 2, card: 3 };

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

type Drag = { x: number; at: number; handle?: "start" | "end"; moved: boolean };

function MomentPlayer({ player, duration, range, onRange, marked }: {
  player: ReturnType<typeof useMomentAudio>;
  duration: number;
  range: FragmentRange;
  onRange?: (range: FragmentRange) => void;
  marked: boolean;
}) {
  const drag = useRef<Drag | null>(null);
  const { position, status, play, stop, bars } = player;
  const active = status === "playing" || status === "loading";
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
    const from = Math.max(range.from, Math.min(at, range.to - 0.05));
    void play(from, range.to);
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || !drag.current) return;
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
          onClick={() => active ? stop(position) : seek(position ?? range.from)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
          style={{ background: INK }}
        >
          {status === "loading" ? <Loader2 className="animate-spin" size={18} /> :
            active ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
        </button>
        <div
          className="relative flex h-11 min-w-0 flex-1 touch-none select-none items-center justify-around rounded focus-within:ring-2 focus-within:ring-orange-500"
          style={{ cursor: onRange ? "crosshair" : "pointer" }}
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={() => { drag.current = null; }}
        >
          {heights.map((height, i) => {
            const at = (i + 0.5) / heights.length * duration;
            const inside = at >= range.from && at <= range.to;
            const played = inside && position !== null && at <= position;
            return <span key={i} aria-hidden className="pointer-events-none w-[1%] max-w-1 rounded-full"
              style={{ height, background: played ? INK : inside && selecting ? ORANGE : BAR }} />;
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

export default function AiMomentReview(props: {
  /** Which clip and moment this screen is playing. */
  caption?: string;
  /** The moment picker's clip. The fragment opens on these bounds. */
  clip?: MomentClip;
  refreshUrl?: () => Promise<string | null>;
  /** A positive answer is saved here, even if the reviewer leaves during Rewrite. */
  initialFragments?: ReviewedFragment[];
  onConfirm?: (label: ReviewLabel, range: FragmentRange, parts: ReviewedFragment[]) => Promise<boolean>;
  busy?: boolean;
  failed?: boolean;
  /** The moment is finished. The list then opens the next moment. */
  onLabeled?: (label: ReviewLabel, range: FragmentRange) => void;
  /** Pairs kept from edited cards. Next with no edit adds nothing. */
  onKept?: (pairs: KeptPair[]) => void;
  /** No ends the moment. */
  onNo?: () => void;
  /** The queue saves Skip before moving on. */
  onSkip?: () => void;
}) {
  const { caption, clip, onConfirm, onLabeled, onKept, onNo, onSkip, busy, failed } = props ?? {};
  const duration = Math.max(0.2, (clip?.end ?? 0.2) - (clip?.start ?? 0));
  const [view, setView] = useState<View>("question");
  const [range, setRange] = useState<FragmentRange>({ from: 0, to: duration });
  const [label, setLabel] = useState<ReviewLabel | null>(null);
  const [parts, setParts] = useState<ReviewedFragment[]>(props.initialFragments ?? []);
  const [currentId, setCurrentId] = useState<string>(() => parts[0]?.id ?? crypto.randomUUID());
  const remaining = useRef<ReviewedFragment[]>([]);
  const [cards, setCards] = useState<WriterCard[]>([]);
  const [cardAt, setCardAt] = useState(0);
  const [draft, setDraft] = useState("");
  const [edited, setEdited] = useState(false);
  const player = useMomentAudio(clip, props.refreshUrl);
  const kept = useRef<KeptPair[]>([]);
  const pause = useRef<ReturnType<typeof setTimeout> | null>(null);
  const card = cards[cardAt];

  useEffect(() => () => {
    if (pause.current) clearTimeout(pause.current);
  }, []);

  const confirmFragment = () => {
    player.stop();
    setView("label");
  };

  const showCard = (list: WriterCard[], index: number) => {
    const next = list[index];
    setCards(list);
    setCardAt(index);
    setDraft(next?.text ?? "");
    setEdited(false);
    setView("card");
  };

  const assembled = () => {
    const rest = parts.filter(p => p.id !== currentId);
    return label ? [...rest, { id: currentId, range, label }].sort((a, b) =>
      a.range.from - b.range.from || a.range.to - b.range.to) : rest;
  };

  const edit = (part?: ReviewedFragment) => {
    player.stop();
    setCurrentId(part?.id ?? crypto.randomUUID());
    setRange(part?.range ?? { from: range.to + 0.2 <= duration ? range.to : 0, to: duration });
    setLabel(part?.label ?? null);
    setView("fragment");
  };

  const nextFragment = () => {
    const next = remaining.current.shift();
    if (!next) {
      onKept?.(kept.current);
      if (label) onLabeled?.(label, range);
      return;
    }
    setRange(next.range);
    setLabel(next.label);
    showCard(openingCards(next.label), 0);
  };

  const openCards = async () => {
    if (!label || busy) return;
    player.stop();
    const reviewed = assembled();
    if (onConfirm && !await onConfirm(label, range, reviewed)) return;
    remaining.current = reviewed.filter(p => openingCards(p.label).length > 0);
    kept.current = [];
    nextFragment();
  };

  const typeCard = (value: string) => {
    setDraft(value);
    if (pause.current) clearTimeout(pause.current);
    const current = cards[cardAt];
    if (!current) return;
    pause.current = setTimeout(() => {
      setEdited(cardWasEdited(current.kind, current.text, value));
    }, PAUSE_MS);
  };

  const nextCard = () => {
    if (pause.current) clearTimeout(pause.current);
    const current = cards[cardAt];
    if (!current || !label) return;
    player.stop();
    const changed = cardWasEdited(current.kind, current.text, draft);
    setEdited(changed);
    if (changed) {
      kept.current = [...kept.current, { heading: cardHeading(current.kind), text: draft.trim() }];
    }
    const list = current.kind === "easier" ? [current, ...cardsAfterEasierWord(draft)] : cards;
    const following = list[cardAt + 1];
    if (!following) return nextFragment();
    showCard(list, cardAt + 1);
  };

  return (
    <main className="mx-auto w-full max-w-[640px] px-6 pb-16 pt-8">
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
          <MomentPlayer player={player} duration={duration} range={range} onRange={setRange} marked={false} />
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (parts[0] && range.from === 0 && range.to === duration) edit(parts[0]);
                else { player.stop(); setView("fragment"); }
              }}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border bg-white text-[15px]"
              style={{ borderColor: LINE, color: INK }}
            >
              <span aria-hidden>😳</span> Yes
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => { player.stop(); onNo?.(); }}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border bg-white text-[15px]"
              style={{ borderColor: LINE, color: INK }}
            >
              <span aria-hidden>😌</span> No
            </button>
            <button type="button" disabled={busy} onClick={() => { player.stop(); onSkip?.(); }} className="px-2 text-[15px]" style={{ color: INK }}>
              Skip
            </button>
          </div>
        </section>
      ) : null}

      {parts.length && (view === "fragment" || view === "label") ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {parts.map((part, i) => <div key={part.id} className="flex items-center rounded-full border text-sm"
            style={{ borderColor: part.id === currentId ? ORANGE : LINE }}>
            <button type="button" className="min-h-11 px-3" disabled={busy}
              onClick={() => {
                if (part.id === currentId) { player.stop(); setView("fragment"); return; }
                if (label) setParts(assembled());
                edit(part);
              }}>
              {fragmentStamp(part.range.from)}–{fragmentStamp(part.range.to)} · {part.label}
            </button>
            <button type="button" className="size-11" disabled={busy} aria-label={`Remove fragment ${i + 1}`}
              onClick={() => {
                const remainingParts = parts.filter(p => p.id !== part.id);
                setParts(remainingParts);
                if (currentId === part.id) edit(remainingParts[0]);
              }}>×</button>
          </div>)}
        </div>
      ) : null}

      {view === "fragment" ? (
        <section className="mt-8">
          <h1 className="m-0 text-[40px] font-semibold tracking-tight" style={{ color: INK }}>Fragment</h1>
          <MomentPlayer player={player} duration={duration} range={range} onRange={setRange} marked />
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
                  disabled={busy}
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
          <div className="mt-4 flex flex-wrap justify-end gap-3">
            <button type="button" disabled={busy} onClick={() => setView("fragment")}
              className="mr-auto min-h-12 text-sm underline">
              {fragmentStamp(range.from)}–{fragmentStamp(range.to)}
            </button>
            <button type="button" disabled={!label || busy} onClick={() => { setParts(assembled()); edit(); }}
              className="h-12 rounded-full border px-5 text-[15px] disabled:opacity-40">+ Fragment</button>
            <button
              type="button"
              data-confirm-label
              disabled={!label || busy}
              aria-busy={busy}
              onClick={() => void openCards()}
              className="h-12 rounded-full px-6 text-[15px] font-medium text-white disabled:opacity-40"
              style={{ background: INK }}
            >
              Confirm label
            </button>
          </div>
        </section>
      ) : null}

      {failed ? <p role="alert" className="mt-3 text-sm text-record">Couldn&apos;t save that. Try again.</p> : null}
      {view === "card" && card ? (
        <section className="mt-8">
          <h1 className="m-0 text-[40px] font-semibold tracking-tight" style={{ color: INK }}>Rewrite</h1>
          <p className="m-0 mt-6 text-[15px]" style={{ color: INK }}>They said</p>
          <MomentPlayer player={player} duration={duration} range={range} marked />
          <label className="mt-6 block text-[15px]" style={{ color: INK }}>
            {cardHeading(card.kind)}
            <textarea
              data-card
              value={draft}
              rows={3}
              onChange={(event) => typeCard(event.target.value)}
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
              data-next
              disabled={busy}
              onClick={nextCard}
              className="h-12 rounded-full px-6 text-[15px] font-medium text-white"
              style={{ background: INK }}
            >
              Next
            </button>
          </div>
        </section>
      ) : null}
    </main>
  );
}
