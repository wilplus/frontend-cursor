import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { legacyChatBackPage, usesLegacyIPhoneBack } from "@/lib/phone/swipeBack";
import { useEdgeSwipe } from "./useEdgeSwipe";

const SETTLE_MS = 160;

/** 1.0 moves the mounted chat pages in WebKit. The regular Back stack owns
 * the navigation, including recording guards, panel order and the draft. */
export function useLegacyChatBack(root: RefObject<HTMLElement | null>, page: string, active: boolean) {
  const underlay = useRef<HTMLElement | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const reset = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    underlay.current?.removeAttribute("data-back-underlay");
    underlay.current?.removeAttribute("inert");
    underlay.current = null;
    if (root.current) {
      delete root.current.dataset.webBack;
      root.current.style.removeProperty("--back-x");
    }
  }, [root]);
  const enabled = active && typeof window !== "undefined" && usesLegacyIPhoneBack();
  useLayoutEffect(() => {
    if (!enabled) return;
    window.addEventListener("pagehide", reset);
    return () => { window.removeEventListener("pagehide", reset); reset(); };
  }, [enabled, page, reset]);
  useEdgeSwipe(enabled, dx => {
    const host = root.current;
    const destination = underlay.current;
    if (!host || !destination || destination.dataset.iphonePage !== legacyChatBackPage()) return reset();
    if (!host.dataset.webBack) {
      destination.setAttribute("data-back-underlay", "");
      destination.setAttribute("inert", "");
      host.dataset.webBack = "dragging";
      const field = document.activeElement;
      if (field instanceof HTMLElement && host.contains(field)) field.blur();
    }
    host.style.setProperty("--back-x", Math.min(window.innerWidth, dx) + "px");
  }, go => {
    const host = root.current;
    const destination = underlay.current;
    if (!host || !destination || timer.current !== undefined) return;
    const mayReturn = () => destination.dataset.iphonePage === legacyChatBackPage() && window.history.state?.__willabOverlay;
    const commit = go && mayReturn();
    host.dataset.webBack = "settling";
    host.style.setProperty("--back-x", commit ? "100%" : "0px");
    timer.current = window.setTimeout(() => {
      if (!commit || !mayReturn()) return reset();
      // The page effect clears the preview when React consumes this one pop.
      window.history.back();
      timer.current = window.setTimeout(reset, 450);
    }, window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : SETTLE_MS);
  }, "left", event => {
    const host = root.current;
    const to = legacyChatBackPage();
    if (timer.current !== undefined || !host || !to || to === page || !(event.target instanceof Node) || !host.contains(event.target)) return false;
    underlay.current = host.querySelector<HTMLElement>(':scope > [data-iphone-page="' + to + '"][hidden]');
    return !!underlay.current;
  });
}
