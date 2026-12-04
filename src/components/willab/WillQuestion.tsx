"use client";

import IPhoneInlineButton from "@/components/willab/chats/IPhoneInlineButton";
import { chatActionClass } from "./chats/chatAction";
import { Children, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import Linkified from "./Linkified";
import { LEAVE_WORDS } from "@/lib/willab/leaveWords";

/* -------------------------------------------------------------------------- */
/*  WillQuestion — Will's one question after a Take (founder 2026-10-20, N82; */
/*  prototype https://claude.ai/artifact/HSRfvDZLDRQizmGJDxMUJz).             */
/*                                                                            */
/*  The backend writes the question as the Take's one ask (kind "text",        */
/*  metadata.offer "will_question") with its tap answers in metadata.chips:    */
/*  what the Take said, what the speaker said for an earlier talk, then the   */
/*  signed answers for their field ("Someone else" last on who it is for,     */
/*  N319 item 8). While it is the newest bubble the answers sit under it, on  */
/*  the right; a tap goes to the backend, which writes it and the reply.      */
/*  Typed words in the message box are an answer too (the backend's chat      */
/*  reads them). The key line (N294 item 2) is said instead: "Record your     */
/*  answer" in the bar records it in the small recording bar (backend N544,   */
/*  WillVoiceAnswer.tsx). No Skip (founder 2026-10-31, N296 item 2): not      */
/*  answering is allowed; a follow-up and the key line have no taps.          */
/* -------------------------------------------------------------------------- */

export const WILL_QUESTION = "will_question";

export type WillQuestionTarget = { arcId: string; takeSessionId: string };

/** Will's question (or its follow-up) in a row's metadata, else null. */
export function willQuestionOf(
  meta: Record<string, unknown> | null | undefined,
): (WillQuestionTarget & { chips: string[] }) | null {
  if (meta?.offer !== WILL_QUESTION) return null;
  const arcId = meta.arc_id;
  const takeSessionId = meta.take_session_id;
  if (typeof arcId !== "string" || typeof takeSessionId !== "string") return null;
  const chips = Array.isArray(meta.chips) ? meta.chips.filter((c): c is string => typeof c === "string") : [];
  return { arcId, takeSessionId, chips };
}

/** Will's question (or its follow-up) waiting for an answer: the newest
 *  bubble drawn (messages oldest first). While it waits the Lounge's mic is
 *  orange and records the answer (backend N296 state 2). */
export function willWaiting(
  drawn: readonly { metadata?: Record<string, unknown> | null }[],
): WillQuestionTarget | null {
  const meta = drawn[drawn.length - 1]?.metadata;
  const will = willQuestionOf(meta);
  const step = meta?.will_question_step;
  return will && (step === "ask" || step === "follow") ? { arcId: will.arcId, takeSessionId: will.takeSessionId } : null;
}

export default function WillQuestionBubble({
  body,
  chips,
  open,
  disabled = false,
  onAnswer,
}: {
  body: string;
  chips: string[];
  /** The newest bubble: its answers are there to tap. */
  open: boolean;
  /** Another answer is already on its way. */
  disabled?: boolean;
  onAnswer?: (choice: string) => Promise<void> | void;
}) {
  // One tap at a time: a second tap before the thread reads again is dropped.
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const tap = (choice: string) => {
    if (disabled || sending.current || !onAnswer) return;
    sending.current = true;
    setBusy(true);
    void Promise.resolve(onAnswer(choice)).finally(() => {
      sending.current = false;
      setBusy(false);
    });
  };
  return (
    <>
      <div data-row="app" data-will-question="" className="mr-auto flex max-w-[85%] flex-col">
        <div data-bubble="" className="whitespace-pre-wrap break-words rounded-2xl bg-muted px-3 py-2 text-[15px] text-foreground">
          <Linkified text={body} />
        </div>
      </div>
      {open && chips.length > 0 ? (
        // The backend lists the most likely first; the rule puts it nearest the
        // thumb (N371). "Something else" is the first of them, at the top: it
        // opens the box for your own words (N483 item 2).
        <TapRow labels={[SOMETHING_ELSE, ...[...chips].reverse()]} disabled={busy || disabled} onTap={tap} dataAttr={{ "data-will-answers": "" }} />
      ) : null}
    </>
  );
}

/** Suggested answers keep their reading order and use the common chat action style. */
export const SHOW_MORE = "Show more";
/** The bar's middle while Will's question waits, and the box it opens
 *  (backend N371, signed). */
export const SOMETHING_ELSE = "Something else";
export const TYPE_YOUR_ANSWER = "Type your answer";

export function TapRow({
  labels,
  even = false,
  disabled = false,
  onTap,
  dataAttr,
}: {
  labels: string[];
  even?: boolean;
  disabled?: boolean;
  onTap: (label: string) => void;
  dataAttr: Record<string, string>;
}) {
  const [all, setAll] = useState(false);
  const shown = labels.length > 4 && !all ? labels.slice(-3) : labels;
  // A lone button is outlined, never filled: filled orange on the right is
  // what one's own sent message looks like (backend N415 item 1).
  const leaves = (label: string) => LEAVE_WORDS.includes(label);
  const goes = !even && shown.length > 1 ? [...shown].reverse().find((l) => !leaves(l)) : undefined;
  const stacked = shown.length > 2;
  const tap = (label: string) => (
    <button
      key={label}
      type="button"
      disabled={disabled}
      onClick={() => onTap(label)}
      data-quiet={leaves(label) ? "" : undefined}
      data-goes={label === goes ? "" : undefined}
      className={chatActionClass}
    >
      {label}
    </button>
  );
  return (
    <div
      {...dataAttr}
      className={`ml-auto flex max-w-[86%] gap-2 pt-0.5 ${stacked ? "flex-col items-end" : "flex-wrap justify-end"}`}
    >
      {shown.length < labels.length ? (
        <button
          type="button"
          data-show-more=""
          onClick={() => setAll(true)}
          className={chatActionClass}
        >
          {SHOW_MORE}
        </button>
      ) : null}
      {shown.map(tap)}
    </div>
  );
}

/** A question that takes more than one answer (N502 item 3): each tap fills
 *  an answer or empties it, in TapRow's own look; Send is in the bar. Used by
 *  a chat's setup question and the way in's first choice (backend N573). */
export function PickRow({
  labels,
  picked,
  onToggle,
  dataAttr,
}: {
  labels: string[];
  picked: string[];
  onToggle: (label: string) => void;
  dataAttr: Record<string, string>;
}) {
  return (
    <div {...dataAttr} className="ml-auto flex max-w-[86%] flex-wrap justify-end gap-2 pt-0.5">
      {labels.map((label) => {
        const on = picked.includes(label);
        return (
          <button
            key={label}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(label)}
            className={chatActionClass}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** Keep the close option first in the action pair. */
export function AnswerPair({
  closeLabel,
  onClose,
  actionLabel,
  onAction,
}: {
  closeLabel: string;
  onClose: () => void;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <TapRow
      labels={[closeLabel, actionLabel]}
      onTap={(label) => (label === actionLabel ? onAction() : onClose())}
      dataAttr={{ "data-answer-pair": "" }}
    />
  );
}

/** A conversational action. Use a link when it navigates to an address. */
export function ChatLink({
  label,
  nativeSymbol,
  onClick,
  href,
  onPointerDown,
}: {
  label: string;
  onClick?: () => void;
  href?: string;
  nativeSymbol?: string;
  onPointerDown?: () => void;
}) {
  const body = (
    <>
      {label}
      <span aria-hidden="true" className="text-[19px] leading-none text-muted-foreground">
        ›
      </span>
    </>
  );
  return href ? (
    <Link href={href} onClick={onClick} onPointerDown={onPointerDown} className={chatActionClass}>
      {body}
    </Link>
  ) : (
    <IPhoneInlineButton appearance={nativeSymbol ? "tinted" : undefined} symbol={nativeSymbol} nativeTitle={label} type="button" onClick={onClick} onPointerDown={onPointerDown} className={chatActionClass}>
      {body}
    </IPhoneInlineButton>
  );
}

/** Links under one bubble: one per line, on Will's side; nothing when
 *  there are none. */
export function ChatLinks({ children }: { children: ReactNode }) {
  if (Children.toArray(children).length === 0) return null;
  return <div className="mr-auto flex max-w-[90%] flex-col items-start gap-0.5 pt-0.5">{children}</div>;
}

/** The box in Will's bar (backend N483 item 2, N498 item 2): you type to
 *  Will only when he asks for your own words. It opens when you tap
 *  "Something else", the first of his answers (`start`), and by itself
 *  while words are what waits: his follow-up with no answers to tap, or
 *  `wordsWait` ("What was missing?"). Your name is never asked here: it
 *  comes from sign-up. Anything typed keeps it; empty, the box you opened
 *  closes when you tap away (`close`). The plan's questions keep typing off
 *  (N319, N323), so they never show it, and words typed before wait. */
export function useWordsBox(
  shown: readonly { metadata?: Record<string, unknown> | null }[],
  typingOff: boolean,
  draft: string,
  box: RefObject<HTMLTextAreaElement | null>,
  wordsWait = false,
): { show: boolean; active: boolean; start: () => void; close: () => void } {
  const asks = willWaiting(shown) !== null && !typingOff;
  const noTaps = asks && (willQuestionOf(shown[shown.length - 1]?.metadata)?.chips.length ?? 0) === 0;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!asks) setOpen(false);
  }, [asks]);
  const focusBox = () => {
    const el = box.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    const caret = el.value.length;
    el.setSelectionRange(caret, caret);
    el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  };
  return {
    show: !typingOff && (!!draft || open || noTaps || wordsWait),
    active: open,
    // The box is drawn and focused inside the tap itself: a phone opens its
    // keyboard only for a focus made while the tap is handled, so a focus a
    // frame later left the box focused, keyboard down, a second tap needed.
    start: () => {
      flushSync(() => setOpen(true));
      focusBox();
    },
    close: () => setOpen(false),
  };
}
