"use client";

import { useRef, type ButtonHTMLAttributes } from "react";
import { useChatSurface } from "@/lib/phone/chatSurface";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { actionStyle?: "upload" | "intro" | "history" };

export default function IPhoneChatActionButton({ actionStyle, children, ...props }: Props) {
  const anchor = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useChatSurface(anchor, "button", Boolean(actionStyle), () => {
    const control = button.current;
    if (!control || document.querySelector('[aria-modal="true"], [role="dialog"]')) return null;
    return { style: actionStyle, title: control.textContent?.trim(), disabled: control.disabled };
  }, event => {
    if (event.action === "press") button.current?.click();
  });

  const control = <button {...props} ref={button}>{children}</button>;
  return actionStyle ? <span ref={anchor} data-iphone-chat-action={actionStyle}>{control}</span> : control;
}
