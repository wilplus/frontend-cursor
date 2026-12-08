import { noteSwipeBack, type ChatBackPage } from "@/lib/phone/swipeBack";
import { useEffect, useRef } from "react";

/* -------------------------------------------------------------------------- */
/*  useBackDismiss — the device Back gesture closes an overlay (D-3)           */
/*                                                                            */
/*  willab overlays are state-based, NOT routes (the always-mounted hub stays   */
/*  put underneath them — architecture invariant). The cost: the iPhone         */
/*  left-edge back-swipe / browser Back runs a real history navigation, so with */
/*  nothing on the stack it walks OFF /chat (e.g. to the signup / welcome       */
/*  screen) instead of just closing the overlay.                                */
/*                                                                            */
/*  Fix: when the overlay opens, push a throwaway history entry. A popstate      */
/*  (Back) then pops an entry and the overlay closes — the hub underneath never  */
/*  unloads, the URL never changes.                                             */
/*                                                                            */
/*  STACKING (R7 fix): popstate is window-GLOBAL — every mounted overlay hears   */
/*  every pop. Without coordination, one overlay's close cascades: its           */
/*  balancing back() fires the other overlays' handlers and collapses the whole  */
/*  stack (roster → student → ideal panel all closing at once). Two rules fix    */
/*  it, tracked through a module-level LIFO of mounted dismissers:               */
/*    1. Only the TOP of the stack acts on a popstate; deeper overlays ignore    */
/*       it (their turn comes when they are on top).                             */
/*    2. The unmount cleanup only pops its own throwaway entry when it is the    */
/*       LAST overlay. With overlays still underneath, the entry is left in      */
/*       place — the user's next Back consumes it and closes the (new) top       */
/*       overlay, which is exactly the LIFO behavior they expect. No balancing   */
/*       pop → nothing to cascade.                                              */
/*                                                                            */
/*  Call once at the top of an overlay that mounts when open and unmounts when   */
/*  closed. EVERY full-screen overlay must use this hook (an inline popstate     */
/*  listener would bypass the stack and reintroduce the cascade).               */
/*                                                                            */
/*  Optional `onBack`: an overlay with internal layout states (e.g. a paged      */
/*  list) can intercept Back to step ONE state back instead of closing. Return   */
/*  true to "consume" the Back (we re-arm a history entry so the next Back is    */
/*  still catchable); return false to let it close as usual.                     */
/* -------------------------------------------------------------------------- */

/** Module-level LIFO of mounted overlay dismissers (tokens). The top entry is
 *  the visually-top overlay — the only one allowed to act on a popstate. */
const dismissStack: symbol[] = [];
/** The overlays that use Back for their own steps (an onBack handler): the
 *  iPhone's edge swipe stays off while one of them is on top (N681). */
const stepsOnBack = new Set<symbol>();
const chatDestinations = new Map<symbol, ChatBackPage>();

/** Tells the app whether its edge swipe may go back (backend N681 item 2). */
function noteTop(): void {
  const top = dismissStack[dismissStack.length - 1];
  noteSwipeBack({ topClosesOnBack: top !== undefined && !stepsOnBack.has(top), chatPage: top && chatDestinations.get(top) });
}

/** Each entry records how many consecutive overlay entries lead back to
 *  the page beneath it. A new route starts with its own history state, and
 *  Back restores the count for the chat it returns to. */
function overlayEntryDepth(pathname: string): number {
  const state = window.history.state;
  if (state?.__willabOverlay !== true || state.__willabOverlayPath !== pathname) return 0;
  const depth = state.__willabOverlayDepth;
  return Number.isSafeInteger(depth) && depth > 0 ? depth : 0;
}

function pushOverlayEntry(pathname: string): void {
  window.history.pushState({
    __willabOverlay: true,
    __willabOverlayPath: pathname,
    __willabOverlayDepth: overlayEntryDepth(pathname) + 1,
  }, "");
}

/** How many overlays are open, one over another. A chat's own swipe acts
 *  only when the chat is the top one (backend N378 item 3). */
export function backDismissDepth(): number {
  return dismissStack.length;
}

function removeFromStack(token: symbol): void {
  const i = dismissStack.lastIndexOf(token);
  if (i >= 0) dismissStack.splice(i, 1);
  stepsOnBack.delete(token);
  chatDestinations.delete(token);
  noteTop();
}

export function useBackDismiss(
  onClose: () => void,
  onBack?: () => boolean,
  enabled = true,
  chatPage?: ChatBackPage,
): () => void {
  // Keep the latest callbacks without re-running the effect (a new closure each
  // render must NOT push a fresh history entry).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  // Set true by the returned suppressor RIGHT BEFORE the overlay unmounts
  // because we're navigating FORWARD (e.g. to /signup). Without this, the
  // cleanup's history.back() (below) would immediately reverse that forward
  // navigation and dump the user back on /chat — the "sign-in goes to chat,
  // not sign-up" bug. Ref (not state) so the flag is readable synchronously
  // inside the cleanup on the same tick the caller sets it.
  const navigatingAwayRef = useRef(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const pathname = window.location.pathname;
    const token = Symbol("backDismiss");
    dismissStack.push(token);
    if (onBackRef.current) stepsOnBack.add(token);
    if (chatPage) chatDestinations.set(token, chatPage);
    noteTop();
    // True once a Back/swipe (popstate) has already popped an entry for us. The
    // unmount cleanup must then NOT call back() again — a second pop would walk
    // PAST /chat (e.g. to /login, which can sit in the stack).
    let closedByPopstate = false;
    pushOverlayEntry(pathname);
    const onPop = () => {
      // Not the top overlay → not our pop. The top one closes; we stay put
      // (rule 1 — this is what stops one pop collapsing the whole stack).
      if (window.location.pathname !== pathname || dismissStack[dismissStack.length - 1] !== token) return;
      // Give the overlay a chance to step its own internal layout state back.
      if (onBackRef.current && onBackRef.current()) {
        // Consumed → re-arm an entry so the next Back is still interceptable.
        pushOverlayEntry(pathname);
        return;
      }
      closedByPopstate = true;
      removeFromStack(token);
      onCloseRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      removeFromStack(token);
      // Closed via X / unmount with our entry still on the history stack:
      // pop it ourselves ONLY when we are the last overlay (no stranded dead
      // entry on the hub). With overlays still underneath, leave the entry —
      // the next Back consumes it and closes the new top overlay (rule 2);
      // popping here would fire THEIR handlers and cascade-close them.
      // Skip after a Back-close (the browser already popped) and when
      // navigating FORWARD (the suppressor — else we'd cancel that very
      // navigation).
      if (closedByPopstate || navigatingAwayRef.current || dismissStack.length > 0) return;

      // DEFERRED ON PURPOSE. One overlay HANDING OFF to another — the project
      // picker unmounting as the Lab mounts — is a single React commit: this
      // cleanup runs, then the incoming overlay's effect runs. Popping here,
      // synchronously, meant the stack looked empty (we had just left, the
      // next one had not yet arrived), so we called back()… and the popstate
      // landed on the INCOMING overlay's listener and closed it. From the user
      // that reads as "I picked a project and nothing happened", which is the
      // whole record flow.
      //
      // Wait until React has mounted any successor. A route push such as
      // Settings has its own history entry by the time the chat unmounts.
      // Only rewind the departing chat's own overlay entries.
      queueMicrotask(() => {
        if (dismissStack.length > 0 || window.location.pathname !== pathname || navigatingAwayRef.current) return;
        const depth = overlayEntryDepth(pathname);
        if (depth > 0) window.history.go(-depth);
      });
    };
  }, [enabled, chatPage]);

  // Call this immediately before triggering a forward navigation that will
  // unmount the overlay (e.g. router.push("/signup")), so the unmount cleanup
  // does NOT history.back() over it.
  return () => {
    navigatingAwayRef.current = true;
  };
}

/* -------------------------------------------------------------------------- */
/*  useBackStop — Back goes no further than this screen (backend N378)         */
/*                                                                            */
/*  The list of chats is the bottom of /chat: Back from a chat comes to it,    */
/*  and Back from it goes nowhere. Behind /chat in the history there can be    */
/*  the sign-in page, and an abrupt swipe on the iPhone can pop more than one  */
/*  entry, so without a stop the swipe walked off /chat onto it.              */
/*                                                                            */
/*  While active, one entry marked as the stop sits on top of /chat's own,     */
/*  under every overlay's throwaway entry. A Back that lands below it (on     */
/*  /chat's own entry) is pushed straight back onto the stop: nothing moves.  */
/*  A Back that lands on the stop or on an overlay's entry is the overlays'    */
/*  business (useBackDismiss above), so a swipe from a chat goes back by one.  */
/* -------------------------------------------------------------------------- */

const STOP_KEY = "__willabBackStop";

function onStopOrAbove(): boolean {
  const state = window.history.state as Record<string, unknown> | null;
  return !!state && (state[STOP_KEY] === true || state.__willabOverlay === true);
}

export function useBackStop(active: boolean): void {
  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    const pathname = window.location.pathname;
    const arm = () => {
      if (window.location.pathname === pathname && !onStopOrAbove()) {
        window.history.pushState({ [STOP_KEY]: true }, "");
      }
    };
    arm();
    window.addEventListener("popstate", arm);
    // Left in place on the way out: it is /chat's own, and popping it here
    // would fire every other listener for nothing.
    return () => window.removeEventListener("popstate", arm);
  }, [active]);
}
