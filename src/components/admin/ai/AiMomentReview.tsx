"use client";

import { useEffect, useRef, useState } from "react";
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
  type ReviewLabel,
  type WriterCard,
} from "./momentReview";

/* -------------------------------------------------------------------------- */
/*  The AI review (founder 2026-12-10, N782).                                   */
/*                                                                            */
/*  Trembling?  — hear the moment, Yes opens the fragment.                     */
/*  Fragment    — two handles choose the slice, then Confirm fragment.         */
/*  Label       — breath/pause, hard word, searching, can't tell, then Confirm label. */
/*  Cards       — one writer card at a time. Next moves on. An edit is kept.   */
/* -------------------------------------------------------------------------- */

const ORANGE = "#CE5B2D";
const INK = "#151515";
const LINE = "#DAD8D5";
const BAR = "#BBB8B4";
const PEACH = "#FBECE3";
const MUTED = "#8A8682";
const PAUSE_MS = 400;

const BARS = [
  12, 18, 24, 20, 14, 8, 3, 3, 3, 3,
  10, 18, 26, 22, 16, 10, 6, 3, 3, 3,
  14, 22, 28, 24, 18, 12, 8, 3, 3, 3, 3,
  12, 20, 26, 18, 12, 8, 3, 3, 3,
];

type View = "question" | "fragment" | "label" | "card";

const STEP: Record<View, number> = { question: 0, fragment: 1, label: 2, card: 3 };

export type MomentClip = {
  /** Where this moment sits in the recording, in seconds. */
  start: number;
  end: number;
  url?: string | null;
};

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

function Wave({ range, marked, duration }: { range: FragmentRange; marked: boolean; duration: number }) {
  const span = Math.max(duration, 0.2);
  return (
    <div className="relative h-8 min-w-0 flex-1" aria-hidden>
      {BARS.map((height, index) => {
        const at = ((index + 0.5) / BARS.length) * span;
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
          <span className="pointer-events-none absolute top-1/2 z-[1] w-2 -translate-x-1/2 -translate-y-1/2 rounded-[3px]" style={{ left: `${(range.from / span) * 100}%`, height: 30, background: ORANGE }} />
          <span className="pointer-events-none absolute top-1/2 z-[1] w-2 -translate-x-1/2 -translate-y-1/2 rounded-[3px]" style={{ left: `${(range.to / span) * 100}%`, height: 30, background: ORANGE }} />
        </>
      ) : null}
    </div>
  );
}

export default function AiMomentReview(props: {
  /** Which clip and moment this screen is playing. */
  caption?: string;
  /** The moment picker's clip. The fragment opens on these bounds. */
  clip?: MomentClip;
  /** The moment is finished. The list then opens the next moment. */
  onLabeled?: (label: ReviewLabel, range: FragmentRange) => void;
  /** Stored drafts for this cause. Null or empty keeps the approved samples. */
  loadDrafts?: (label: ReviewLabel) => Promise<WriterCard[] | null>;
  /** Save as they type, and on Next. A failure still moves on. */
  onCard?: (
    card: WriterCard,
    text: string,
    commit: boolean,
    cause: ReviewLabel,
  ) => Promise<{ cards?: WriterCard[] } | void> | { cards?: WriterCard[] } | void;
  /** Pairs kept from edited cards. Next with no edit adds nothing. */
  onKept?: (pairs: KeptPair[]) => void;
  /** No ends the moment. */
  onNo?: () => void;
  /** Skip keeps nothing. */
  onSkip?: () => void;
}) {
  const { caption, clip, onLabeled, onKept, onNo, onSkip, loadDrafts, onCard } = props ?? {};
  const duration = Math.max(0.2, (clip?.end ?? 0.2) - (clip?.start ?? 0));
  const [view, setView] = useState<View>("question");
  const [range, setRange] = useState<FragmentRange>({ from: 0, to: duration });
  const [label, setLabel] = useState<ReviewLabel>("searching");
  const [cards, setCards] = useState<WriterCard[]>([]);
  const [cardAt, setCardAt] = useState(0);
  const [draft, setDraft] = useState("");
  const [edited, setEdited] = useState(false);
  const saving = useRef(false);
  const serverCards = useRef(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const kept = useRef<KeptPair[]>([]);
  const pause = useRef<ReturnType<typeof setTimeout> | null>(null);
  const card = cards[cardAt];

  const stopPlayback = () => {
    audio.current?.pause();
  };

  useEffect(() => () => {
    stopPlayback();
    if (pause.current) clearTimeout(pause.current);
  }, []);

  const play = async (from: number, to: number) => {
    const url = clip?.url;
    if (!url) return;
    if (!audio.current || audio.current.src !== url) {
      audio.current?.pause();
      audio.current = new Audio(url);
    }
    const node = audio.current;
    const origin = clip?.start ?? 0;
    const begin = origin + from;
    const stopAt = origin + to;
    const seek = () => {
      try {
        node.currentTime = begin;
      } catch {
        /* not ready */
      }
    };
    if (node.readyState >= 1) seek();
    else node.addEventListener("loadedmetadata", seek, { once: true });
    node.ontimeupdate = () => {
      if (node.currentTime >= stopAt) node.pause();
    };
    try {
      await node.play();
    } catch {
      /* no device */
    }
  };

  const trim = (handle: "start" | "end", value: string) => {
    if (saving.current) return;
    stopPlayback();
    setRange((current) => trimFragment(handle, Number(value), current, duration));
  };

  const confirmFragment = () => {
    saving.current = true;
    stopPlayback();
    setView("label");
    saving.current = false;
  };

  const showCard = (list: WriterCard[], index: number) => {
    const next = list[index];
    setCards(list);
    setCardAt(index);
    setDraft(next?.text ?? "");
    setEdited(false);
    setView("card");
  };

  const openCards = () => {
    stopPlayback();
    kept.current = [];
    const show = (list: WriterCard[], fromServer: boolean) => {
      if (list.length === 0) {
        onKept?.([]);
        onLabeled?.(label, range);
        return;
      }
      serverCards.current = fromServer;
      showCard(list, 0);
    };
    if (!loadDrafts) {
      show(openingCards(label), false);
      return;
    }
    void loadDrafts(label).then((loaded) => {
      const stored = loaded && loaded.length ? loaded : null;
      show(stored ?? openingCards(label), stored !== null);
    }).catch(() => show(openingCards(label), false));
  };

  const typeCard = (value: string) => {
    setDraft(value);
    if (pause.current) clearTimeout(pause.current);
    const current = cards[cardAt];
    if (!current) return;
    pause.current = setTimeout(() => {
      const edited = cardWasEdited(current.kind, current.text, value);
      setEdited(edited);
      if (edited) void onCard?.(current, value, false, label);
    }, PAUSE_MS);
  };

  const nextCard = () => {
    if (pause.current) clearTimeout(pause.current);
    const current = cards[cardAt];
    if (!current) return;
    stopPlayback();
    const changed = cardWasEdited(current.kind, current.text, draft);
    setEdited(changed);
    if (changed) {
      kept.current = [...kept.current, { heading: cardHeading(current.kind), text: draft.trim() }];
    }
    const sampleList = !serverCards.current && current.kind === "easier"
      ? [current, ...cardsAfterEasierWord(draft)]
      : cards;
    const go = (replacement?: WriterCard[]) => {
      const list = replacement && replacement.length ? replacement : sampleList;
      const here = list.findIndex((item) => item.kind === current.kind);
      const following = list[(here >= 0 ? here : cardAt) + 1];
      if (!following) {
        onKept?.(kept.current);
        onLabeled?.(label, range);
        return;
      }
      showCard(list, (here >= 0 ? here : cardAt) + 1);
    };
    const saved = onCard?.(current, draft, true, label);
    if (saved && typeof (saved as Promise<unknown>).then === "function") {
      void (saved as Promise<{ cards?: WriterCard[] } | void>).then((body) => go(body?.cards)).catch(() => go());
      return;
    }
    go((saved as { cards?: WriterCard[] } | void)?.cards);
  };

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
              onClick={() => void play(0, duration)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
              style={{ background: INK }}
            >
              <PlayGlyph />
            </button>
            <Wave range={range} marked={false} duration={duration} />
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
              onClick={() => onNo?.()}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border bg-white text-[15px]"
              style={{ borderColor: LINE, color: INK }}
            >
              <span aria-hidden>😌</span> No
            </button>
            <button type="button" onClick={() => onSkip?.()} className="px-2 text-[15px]" style={{ color: INK }}>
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
              <Wave range={range} marked duration={duration} />
              <input
                className="ai-fragment-range"
                type="range"
                min={0}
                max={duration}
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
                max={duration}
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
              onClick={openCards}
              className="h-12 rounded-full px-6 text-[15px] font-medium text-white"
              style={{ background: INK }}
            >
              Confirm label
            </button>
          </div>
        </section>
      ) : null}

      {view === "card" && card ? (
        <section className="mt-8">
          <h1 className="m-0 text-[40px] font-semibold tracking-tight" style={{ color: INK }}>Rewrite</h1>
          <p className="m-0 mt-6 text-[15px]" style={{ color: INK }}>They said</p>
          <div className="mt-3 flex h-16 items-center gap-3 rounded-full border bg-white px-2" style={{ borderColor: LINE }}>
            <button
              type="button"
              aria-label="Play"
              onClick={() => void play(range.from, range.to)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
              style={{ background: INK }}
            >
              <PlayGlyph />
            </button>
            <Wave range={range} marked duration={duration} />
          </div>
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
