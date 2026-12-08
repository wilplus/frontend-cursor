"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { isNativeApp } from "@/lib/auth/nativeSignIn";

/* The keyboard in the iPhone app (backend N561 item 2). The keyboard plugin
 * works natively, set in capacitor.config.ts: it hides the grey bar with the
 * arrows and "Done", and shrinks the page to the space above the keyboard,
 * so the text box sits on it. No script of the plugin is loaded here.
 *
 * Older shells have no UIKit composer. Tapping or starting a scroll in the
 * conversation releases the web editor while React retains the draft. */
export default function NativeKeyboard() {
  useEffect(() => {
    if (!isNativeApp()) return;
    const root = document.documentElement;
    const webKeyboard = Capacitor.getPlatform() === "ios" && !Capacitor.isPluginAvailable("ChatSurface");
    const dismissOnBackground = (event: PointerEvent) => {
      const field = document.activeElement;
      if (!(field instanceof HTMLElement) || !field.matches("textarea,input,[contenteditable=true]")) return;
      const chat = field.closest("[data-iphone-chat]");
      const target = event.target;
      if (!chat || !(target instanceof Element) || !chat.contains(target)) return;
      if (!target.closest("textarea,input,button,a,label,select,[contenteditable=true],[role=button]")) field.blur();
    };
    if (webKeyboard) document.addEventListener("pointerdown", dismissOnBackground, true);
    const shown = () => {
      root.dataset.keyboard = "open";
    };
    const hidden = () => {
      delete root.dataset.keyboard;
      // iOS scrolls the page to show a focused text box and can leave it
      // there, the top bar under the clock: the page itself never scrolls.
      requestAnimationFrame(() => {
        if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
      });
    };
    window.addEventListener("keyboardWillShow", shown);
    window.addEventListener("keyboardWillHide", hidden);
    return () => {
      document.removeEventListener("pointerdown", dismissOnBackground, true);
      window.removeEventListener("keyboardWillShow", shown);
      window.removeEventListener("keyboardWillHide", hidden);
      hidden();
    };
  }, []);
  return null;
}
