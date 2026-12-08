import { useEffect, useRef } from "react";

/* -------------------------------------------------------------------------- */
/*  The swipe from the left edge, back from a chat (backend N378 item 3), and  */
/*  from the right edge, forward from the list to the chat you just left      */
/*  (N436).                                                                   */
/*                                                                            */
/*  In the iPhone app the system's own swipes are off, so the screen follows   */
/*  the finger here: a touch that starts at the `from` edge and moves away     */
/*  from it drags the screen (`onMove`, how far), and on release goes when it  */
/*  went far enough or fast enough (`onEnd(true)`), else springs back          */
/*  (`onEnd(false)`). Safari has its own swipes, so this is for the app only   */
/*  (the caller says).                                                         */
/* -------------------------------------------------------------------------- */

const EDGE_PX = 24;
const DECIDE_PX = 8;

export function useEdgeSwipe(
  enabled: boolean,
  onMove: (dx: number) => void,
  onEnd: (go: boolean) => void,
  from: "left" | "right" = "left",
  canStart?: (event: TouchEvent) => boolean,
): void {
  const moveRef = useRef(onMove);
  moveRef.current = onMove;
  const endRef = useRef(onEnd);
  endRef.current = onEnd;

  const startRef = useRef(canStart);
  startRef.current = canStart;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    let start: { x: number; y: number; at: number } | null = null;
    let dragging = false;
    let dx = 0;
    const stop = () => {
      start = null;
      dragging = false;
      dx = 0;
    };
    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      const atEdge = t && (from === "left" ? t.clientX <= EDGE_PX : t.clientX >= window.innerWidth - EDGE_PX);
      if (dragging) endRef.current(false);
      stop();
      if (e.touches.length !== 1 || !t || !atEdge || startRef.current?.(e) === false) return;
      start = { x: t.clientX, y: t.clientY, at: Date.now() };
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!start || !t) return;
      if (e.touches.length !== 1) {
        if (dragging) endRef.current(false);
        return stop();
      }
      dx = Math.max(0, from === "left" ? t.clientX - start.x : start.x - t.clientX);
      if (!dragging) {
        // Up or down first: a scroll, not a swipe.
        if (Math.abs(t.clientY - start.y) > DECIDE_PX && Math.abs(t.clientY - start.y) > dx) return stop();
        if (dx < DECIDE_PX) return;
        dragging = true;
      }
      if (e.cancelable) e.preventDefault();
      moveRef.current(dx);
    };
    const onFinish = (e: TouchEvent) => {
      if (dragging && start) {
        const speed = dx / Math.max(1, Date.now() - start.at);
        endRef.current(e.type === "touchend" && (dx > window.innerWidth / 3 || (speed > 0.5 && dx > 30)));
      }
      stop();
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onFinish);
    window.addEventListener("touchcancel", onFinish);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onFinish);
      window.removeEventListener("touchcancel", onFinish);
    };
  }, [enabled, from]);
}
