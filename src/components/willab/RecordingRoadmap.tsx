"use client";

import IPhoneInlineButton from "@/components/willab/chats/IPhoneInlineButton";
import { useCallback, useLayoutEffect, useMemo, useRef, type MouseEvent, type ReactNode } from "react";
import { ENTER_OFFSET_PX, type Dir } from "@/lib/willab/recordingGesture";
import { WILLAB_CONTENT_RAIL } from "@/lib/willab/layout";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import type { PresentationSlide } from "./presentation";
import SlideStage from "./SlideStage";
import { isFirstTakeDeck } from "@/lib/willab/firstTake";
import { isDefaultDeckText } from "@/lib/willab/defaultDeck";
import {
  recordingCopy,
  recordingSlidesInLocale,
} from "./recordingCopy";
import { useRecordingGestures } from "./useRecordingGestures";
import { practiceSlideRange, type PracticeResumeSelection } from "@/lib/willab/practiceResume";

export interface RecordingRoot {
  slideIndex: number;
  text: string;
  type: "flagship" | "neutral";
}

/**
 * The canonical manual rehearsal navigator (founder lock 2026-10-12, the
 * recording screens, N70).
 *
 * Back and Next slide sit above the composer. Arrow keys change slides too.
 * The mic slot enables Finish take on the last slide.
 *
 * ONLY THE SLIDE AND ITS HELPER WORDS MOVE, sideways: Next sends them out to
 * the left and lands the next ones from the right; Back the reverse. The top
 * bar, the composer and the buttons are not touched by a move. Every slide
 * change reaches the overlay's setter, which timestamps it into the timeline
 * the backend buckets words with. Nothing here follows audio.
 */
/** How the slide is drawn (backend N462; the prototype "Your one thing").
 *  The poster for the first Take's questions, the default presentation and
 *  an answer's question; an uploaded deck is drawn as itself. Tall, down to
 *  the strip with a mark for each slide under it (backend N449 item 4), when
 *  the Take has no helper words: the first Take never has any; with helper
 *  words the slide keeps its 16:9 box, so they keep their place (Never 5). */
export function stageLook(
  slides: readonly { title: string; body: string }[],
  presentationRef: string | null,
  asks: string | null,
  roots: readonly unknown[],
): { poster: boolean; tall: boolean } {
  if (presentationRef) return { poster: false, tall: false };
  const firstTake = isFirstTakeDeck(slides);
  const poster = firstTake || isDefaultDeckText(slides) || !!asks;
  return { poster, tall: firstTake || (poster && roots.length === 0) };
}

export default function RecordingRoadmap({
  slides,
  presentationRef,
  currentSlide,
  roots,
  onSlideChange,
  composer,
  asks = null,
  practiceSelection = null,
  fillPane = false,
}: {
  slides: PresentationSlide[];
  presentationRef: string | null;
  currentSlide: number;
  roots: RecordingRoot[];
  onSlideChange: (slideIndex: number) => void;
  composer: ReactNode;
  /** An answer's person: "{name} asks" over the question (backend N441 item 7). */
  asks?: string | null;
  practiceSelection?: PracticeResumeSelection | null;
  fillPane?: boolean;
}) {
  const { first, last: lastSlide } = practiceSlideRange(practiceSelection, slides.length);
  const locale = useUiLocale();
  const copy = recordingCopy(locale);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const slideBoxRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const currentSlideRef = useRef(currentSlide);
  const directionRef = useRef<Dir>(1);
  const onSlideChangeRef = useRef(onSlideChange);
  currentSlideRef.current = currentSlide;
  onSlideChangeRef.current = onSlideChange;

  const currentRoots = useMemo(
    () => roots.filter((root) => root.slideIndex === currentSlide),
    [currentSlide, roots]
  );
  const displaySlides = useMemo(
    () => presentationRef ? slides : recordingSlidesInLocale(slides, locale),
    [locale, presentationRef, slides],
  );

  // A slide arriving forward opens at the top of its words; one arriving
  // back opens at their end, where the speaker left that way.
  // Layout, not passive: it must hold before the landing paints.
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    scroller.scrollTop =
      directionRef.current === -1
        ? Math.max(0, scroller.scrollHeight - scroller.clientHeight)
        : 0;
  }, [currentRoots.length, currentSlide]);

  const canGo = useCallback(
    (dir: Dir) => {
      const next = currentSlideRef.current + dir;
      return next >= first && next <= lastSlide;
    },
    [first, lastSlide]
  );

  const { glide, enter } = useRecordingGestures({
    root: () => stageRef.current,
    moving: () =>
      [slideBoxRef.current, scrollRef.current].filter(
        (el): el is HTMLDivElement => el !== null
      ),
    scroller: () => scrollRef.current,
    travel: () => {
      const stage = stageRef.current;
      return stage ? Math.round(stage.clientWidth * 0.35) || 160 : 160;
    },
    canGo,
    go: (dir) => goToSlide(currentSlideRef.current + dir),
  });

  const goToSlide = useCallback(
    (index: number) => {
      const next = Math.min(Math.max(index, first), lastSlide);
      if (slides.length === 0 || next === currentSlideRef.current) return;
      const dir: Dir = next < currentSlideRef.current ? -1 : 1;
      glide(dir, () => {
        directionRef.current = dir;
        currentSlideRef.current = next;
        onSlideChangeRef.current(next);
      });
    },
    [glide, slides.length, first, lastSlide]
  );

  /** Back / Next slide. After a mouse click the focus goes back to the page,
   *  so Space still means forward; only a button reached with Tab keeps its
   *  own Space and Enter (keys lock N70.1: `if(ev.detail!==0) focusKeys()`). */
  const press = (index: number) => (event: MouseEvent<HTMLButtonElement>) => {
    goToSlide(index);
    if (event.detail !== 0) event.currentTarget.blur();
  };

  // The entrance, once: the content lands; the frame around it is already
  // still.
  useLayoutEffect(() => {
    enter(ENTER_OFFSET_PX);
    // Mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const last = currentSlide >= lastSlide;
  const { poster, tall } = stageLook(slides, presentationRef, asks, roots);
  const fillsHeight = fillPane || tall;
  const anchors = tall || (fillPane && !currentRoots.length) ? "h-0 flex-none overflow-hidden"
    : fillPane ? "h-[clamp(3rem,20dvh,8rem)] flex-none" : "flex-1";

  return (
    <>
    <div ref={stageRef} className="flex min-h-0 flex-1 flex-col">
      <div
        ref={slideBoxRef}
        className={fillsHeight ? "flex min-h-0 flex-1 flex-col gap-3 pb-1 will-change-transform" : "shrink-0 pb-4 will-change-transform"}
      >
        <div data-recording-slide="" className={fillsHeight ? "min-h-0 flex-1" : undefined}>
          <SlideStage
            slides={displaySlides}
            presentationRef={presentationRef}
            current={currentSlide}
            asks={asks}
            tall={fillsHeight}
            poster={poster}
          />
        </div>
        {tall ? (
          <div data-testid="question-marks" className="flex shrink-0 gap-1" aria-hidden="true">
            {slides.map((slide, i) => (
              <span
                key={`${i}-${slide.title}`}
                data-mark={i === currentSlide ? "on" : i < currentSlide ? "done" : "to-come"}
                className={`h-[5px] flex-1 rounded-full ${
                  i === currentSlide ? "bg-primary" : i < currentSlide ? "bg-foreground" : "bg-muted"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className={`relative min-h-0 ${anchors}`}>
        <div
          ref={scrollRef}
          tabIndex={-1}
          className="scrollbar-none h-full overflow-y-auto overscroll-contain outline-none will-change-transform"
          aria-label={`${copy.speakingAnchors} ${currentSlide + 1}`}
        >
          <div className="flex min-h-full flex-col justify-center py-6">
            {/* NO KICKER over the cues (founder 2026-09-29: "no need for the
                little title 'helper words'"); the orange words are the
                helper words, and the picker already named them. */}
            {currentRoots.map((root, rootIndex) => (
              <p
                key={`${rootIndex}-${root.text}`}
                // Every helper word is orange, neutral ones too (founder
                // 2026-10-07: "make them orange!").
                className={`${rootIndex === 0 ? "" : "mt-6"} text-[clamp(1.4rem,4.2vw,1.9rem)] font-semibold leading-[1.35] text-primary`}
              >
                {root.text}
              </p>
            ))}
          </div>
        </div>

      </div>
    </div>

      <div
        data-testid="recording-strip"
        className={`relative z-10 ${fillPane ? WILLAB_CONTENT_RAIL : "-mx-3"} shrink-0 bg-background pt-2`}
      >
        <div className="flex gap-2.5 px-2">
          {lastSlide > first ? (
            <IPhoneInlineButton appearance="tinted" symbol="chevron.backward"
              type="button"
              onClick={press(currentSlide - 1)}
              disabled={currentSlide === first}
              className="flex h-12 flex-1 items-center justify-center rounded-2xl border-[1.5px] border-border bg-background text-[15px] font-semibold text-foreground disabled:opacity-35"
            >
              {copy.back}
            </IPhoneInlineButton>
          ) : null}
          {last ? null : (
            <IPhoneInlineButton appearance="filled" symbol="chevron.forward"
              type="button"
              onClick={press(currentSlide + 1)}
              className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-foreground text-[15px] font-semibold text-background"
            >
              {copy.nextSlide}
            </IPhoneInlineButton>
          )}
        </div>
        {composer}
      </div>
    </>
  );
}
