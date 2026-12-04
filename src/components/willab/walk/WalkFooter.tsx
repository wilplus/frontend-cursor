import IPhoneInlineButton from "@/components/willab/chats/IPhoneInlineButton";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import ChatComposer from "../chats/ChatComposer";
import { useInlineWalkHost } from "./InlineWalkHost";

/* -------------------------------------------------------------------------- */
/*  WalkFooter — one black pill, grey links under it, never beside it          */
/*  (founder lock 2026-10-06). Anything passed as children (the recording      */
/*  strip) sits above the pill. The Exercise thread stacks two pills: the     */
/*  outlined Practise over a black Next (founder 2026-10-16).                 */
/* -------------------------------------------------------------------------- */

export type WalkAction = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  testId?: string;
};

export function WalkPill({ action, dot = false, outline = false, nativeChat = false }: { action: WalkAction; dot?: boolean; outline?: boolean; nativeChat?: boolean }) {
  return (
    <IPhoneInlineButton appearance={nativeChat ? (outline ? "tinted" : "filled") : undefined}
      type="button"
      data-walk-pill
      data-testid={action.testId}
      onClick={action.onClick}
      disabled={action.disabled}
      data-walk-pill-outline={outline ? "true" : undefined}
      className={`walk-press flex h-[54px] w-full items-center justify-center gap-[9px] rounded-full text-center text-[16px] font-semibold disabled:cursor-default disabled:opacity-30 ${
        outline ? "border-[1.5px] border-foreground bg-background text-foreground" : "bg-foreground text-background"
      }`}
    >
      {dot ? <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-record" /> : null}
      {action.label}
    </IPhoneInlineButton>
  );
}

export function WalkLink({ action, nativeChat = false }: { action: WalkAction; nativeChat?: boolean }) {
  return (
    <IPhoneInlineButton appearance={nativeChat ? "plain" : undefined}
      type="button"
      data-walk-link
      data-testid={action.testId}
      onClick={action.onClick}
      disabled={action.disabled}
      className="walk-press flex h-10 w-full items-center justify-center text-[16px] text-muted-foreground"
    >
      {action.label}
    </IPhoneInlineButton>
  );
}

/** Start or retry a spoken exercise from the mic slot. */
export function WalkMic({ action, secondary }: { action: WalkAction; secondary?: WalkAction }) {
  const host = useInlineWalkHost();
  const composer = (
    <ChatComposer
      voiceRequired
      mic={{ start: action.onClick, label: action.label, disabled: action.disabled, attrs: { "data-testid": action.testId } }}
      above={secondary ? <WalkLink action={secondary} /> : null}
    />
  );
  return host?.recordingDock ? createPortal(composer, host.recordingDock) : composer;
}

export default function WalkFooter({
  pill,
  second = null,
  dot = false,
  outline = false,
  links = [],
  children,
}: {
  pill?: WalkAction | null;
  /** A black pill under the first: Next under the outlined Practise in the
   *  Exercise thread (founder 2026-10-16). */
  second?: WalkAction | null;
  /** The record dot inside the pill ("Record Take N"). */
  dot?: boolean;
  /** White with a black outline: Practise in the voice Exercise's thread
   *  (founder 2026-10-13, P2 A). */
  outline?: boolean;
  links?: readonly WalkAction[];
  children?: ReactNode;
}) {
  return (
    <div data-walk-footer className="bar-space flex flex-col gap-1">
      {children}
      {pill ? <WalkPill action={pill} dot={dot} outline={outline} /> : null}
      {second ? <WalkPill action={second} /> : null}
      {links.map((link) => (
        <WalkLink key={link.label} action={link} />
      ))}
    </div>
  );
}
