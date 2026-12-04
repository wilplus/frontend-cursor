"use client";

import { useRef, type ButtonHTMLAttributes } from "react";
import { useChatSurface } from "@/lib/phone/chatSurface";

type Style = "plain" | "tinted" | "filled" | "icon" | "menu";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  appearance?: Style;
  symbol?: string;
  nativeTitle?: string;
  nativeSubtitle?: string;
};

/** Keep WebKit's actual button under its UIKit drawing. A drag over a control
 * still scrolls the thread. A tap retains the browser's clipboard, media and
 * form activation, and VoiceOver sees the original label and state once. */
export default function IPhoneInlineButton({ appearance, symbol, nativeTitle, nativeSubtitle, children, ...props }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  useChatSurface(ref, "inline", Boolean(appearance), () => {
    const button = ref.current;
    if (!button || button.closest("[hidden], [inert]")) return null;
    const rect = button.getBoundingClientRect();
    const modal = Array.from(document.querySelectorAll<HTMLElement>('[aria-modal="true"], [role="dialog"]'))
      .filter(panel => panel.getClientRects().length).at(-1);
    if ((modal && !modal.contains(button)) || rect.top < 0 || rect.bottom > window.innerHeight ||
        rect.left < 0 || rect.right > window.innerWidth) return null;
    // At a scroll-container edge, let WebKit clip its own button.
    const midY = rect.top + rect.height / 2;
    if (![rect.left + 2, rect.right - 2].every(x => button.contains(document.elementFromPoint(x, midY)))) return null;
    const title = nativeTitle ?? button.textContent?.trim() ?? "";
    return { appearance, symbol, title, subtitle: nativeSubtitle, disabled: button.disabled, highlighted: button.matches(":active"),
      selected: button.getAttribute("aria-pressed") === "true" };
  });
  return <button {...props} ref={ref} data-iphone-control={appearance}>{children}</button>;
}
