"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { WalkLink } from "./walk/WalkFooter";
import { LensInput } from "./chats/ChatLens";
import { transcribeChatAnswer } from "@/services/api/willQuestion";
import { LENS_COPY as COPY } from "@/lib/willab/lensCopy";
import OverlayCloseButton from "./OverlayCloseButton";
import { CHUNK_DELAY_MS, TypingGlyph } from "./TypingDots";
import { useVoiceNote } from "./useVoiceNote";
import ChatComposer from "./chats/ChatComposer";
import WalkMessage from "./walk/WalkMessage";
import { WalkSpeakerBubble } from "./walk/WalkThread";

export type Item = { id: number; who: "will" | "me"; node: ReactNode };

/** The lens was closed: the script stops where it stands. */
export class Closed extends Error {}

export type Ui = {
  add: (who: Item["who"], node: ReactNode) => void;
  typing: (on: boolean) => void;
  dock: (node: ReactNode) => void;
  alive: () => boolean;
};

export function script(ui: Ui) {
  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) =>
      setTimeout(() => (ui.alive() ? resolve() : reject(new Closed())), ms),
    );
  async function say(...nodes: ReactNode[]) {
    for (const node of nodes) {
      ui.typing(true);
      await wait(CHUNK_DELAY_MS);
      ui.typing(false);
      ui.add("will", node);
      await wait(CHUNK_DELAY_MS);
    }
  }
  async function me(node: ReactNode) {
    ui.add("me", node);
    await wait(200);
  }
  function ask<T>(render: (done: (value: T) => void) => ReactNode, input = false): Promise<T> {
    if (!ui.alive()) return Promise.reject(new Closed());
    return new Promise<T>((resolve) => {
      const control = render((value) => {
        ui.dock(null);
        resolve(value);
      });
      ui.dock(input ? <LensInput>{control}</LensInput> : control);
    });
  }
  return { say, me, ask, askWords: <T,>(render: (done: (value: T) => void) => ReactNode) => ask(render, true) };
}

export type Script = ReturnType<typeof script>;

/* ── The dock ──────────────────────────────────────────────────────────── */

export function DockColumn({ children }: { children: ReactNode }) {
  // In the Lounge's shell: 8px from the sides and the bottom (N505).
  return <div className="-mx-2 flex flex-col gap-2">{children}</div>;
}

/** Said with the small mic, or typed; Skip leaves it. ``null`` is a skip. */
export function WordsDock({ onAnswer }: { onAnswer: (text: string | null) => void }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const note = useVoiceNote({
    maxSeconds: 300,
    onDone: async ({ audio, durationMs }) => {
      setSending(true);
      const reply = await transcribeChatAnswer(audio, durationMs);
      setSending(false);
      if (reply) onAnswer(reply.text);
    },
  });
  return (
    <DockColumn>
      <ChatComposer
        placeholder={COPY.field}
        value={text}
        onValue={setText}
        onSend={(words) => onAnswer(words.trim())}
        sendLabel={COPY.next}
        busy={sending}
        mic={{ label: "Voice note", start: () => void note.start(), disabled: sending }}
        recording={note.phase === "recording" ? {
          elapsedMs: note.elapsedMs, discard: note.cancel, stop: note.send,
        } : undefined}
        status={sending ? <p role="status" className="px-3 py-1"><TypingGlyph /></p> : null}
        above={note.phase !== "recording" && !sending ? <WalkLink action={{ label: COPY.skip, onClick: () => onAnswer(null) }} /> : null}
      />
    </DockColumn>
  );
}

/** A field with the words, a black pill to keep them, and Back when there is
 *  somewhere to go back to. */
export function EditorDock({
  nativeChat = false,
  value,
  label,
  onKeep,
  onBack,
}: {
  value: string;
  label: string;
  nativeChat?: boolean;
  onKeep: (text: string) => void;
  onBack?: () => void;
}) {
  const [text, setText] = useState(value);
  return (
    <DockColumn>
      <ChatComposer phoneChat={nativeChat} value={text} onValue={setText} newlines inputLabel={label} sendLabel={label}
        onSend={(words) => onKeep(words.trim())}
        above={onBack ? <WalkLink nativeChat={nativeChat} action={{ label: COPY.back, onClick: onBack }} /> : null} />
    </DockColumn>
  );
}

export function LensFrame({
  items,
  typing,
  dock,
  onClose,
  label,
}: {
  items: readonly Item[];
  typing: boolean;
  dock: ReactNode;
  onClose: () => void;
  label: string;
}) {
  const body = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = body.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items.length, typing, dock]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="walk-ov flex h-full w-full flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)] text-[17px] leading-[1.55] text-foreground"
    >
      <div className="walk-ovtop flex min-h-[44px] items-center justify-between px-2.5 pt-2">
        <nav aria-label={label} className="flex min-w-0 items-center gap-0.5 text-[13.5px] font-semibold">
          <span className="flex h-9 w-9 items-center justify-center text-muted-foreground opacity-25" aria-hidden>
            <ChevronLeft className="h-5 w-5" />
          </span>
          <span className="min-w-0 truncate">{label}</span>
          <span className="flex h-9 w-9 items-center justify-center text-muted-foreground opacity-25" aria-hidden>
            <ChevronRight className="h-5 w-5" />
          </span>
        </nav>
        <OverlayCloseButton onClick={onClose} className="walk-press-sm mr-2.5" />
      </div>
      <div
        ref={body}
        data-walk-thread-body
        className="relative flex min-h-0 flex-1 flex-col px-5 py-3.5 scrollbar-none overflow-y-auto overscroll-contain"
      >
        <div className="mt-auto flex flex-col gap-4">
          {items.map((item) =>
            item.who === "me" ? (
              <div key={item.id} className="walk-bubble-in">
                <WalkSpeakerBubble>{item.node}</WalkSpeakerBubble>
              </div>
            ) : (
              <WalkMessage key={item.id} className="walk-bubble-in">
                {item.node}
              </WalkMessage>
            ),
          )}
          {typing ? (
            <div className="flex max-w-[94%]">
              <div className="rounded-[22px] bg-muted px-[17px] py-[19px]">
                <TypingGlyph />
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <div data-walk-dock className="bar-space shrink-0 bg-background">
        {dock}
      </div>
    </div>
  );
}
