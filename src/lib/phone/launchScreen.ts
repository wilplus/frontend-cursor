import { Capacitor } from "@capacitor/core";

/* The iPhone app's launch screen stays until the page has drawn (backend
 * N661 item 2), so no blank white page shows between the mark and the chat.
 * The app holds it for at most a few seconds on its own (capacitor.config.ts,
 * `launchShowDuration`); the site ends it sooner here, once what is on screen
 * is the page and not a full-screen wait. A browser, the home-screen app and
 * an app version without the plugin have no launch screen to hide: nothing
 * runs for them. */

const STARTUP_WAITS = "[data-viewport-wait], [data-loading-surface='generic'], [data-chat-list-loading]";

/** A slow or interrupted load must eventually expose the page's recovery controls. */
export const WATCH_MS = 12000;

let hidden = false;

function inAppWithLaunchScreen(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("SplashScreen");
  } catch {
    return false;
  }
}

/** Only the visible destination can hold launch. The iPhone keeps its other
 *  chat panels mounted for Back, including their independent loading states. */
export function pageHasDrawn(doc: Document): boolean {
  const content = doc.querySelector("[data-app-content]") ?? doc.body;
  if (!content.firstElementChild) return false;
  return !Array.from(content.querySelectorAll<HTMLElement>(STARTUP_WAITS)).some(wait => {
    if (wait.closest("[hidden]") || wait.checkVisibility?.() === false) return false;
    const list = wait.closest("[data-chat-list]");
    return !list?.querySelector("[data-chat-row]:not(:disabled)");
  });
}

/** Hide the launch screen, once. Never throws. */
export function hideLaunchScreen(): void {
  if (hidden || !inAppWithLaunchScreen()) return;
  hidden = true;
  void import("@capacitor/splash-screen")
    .then(({ SplashScreen }) => SplashScreen.hide({ fadeOutDuration: 150 }))
    .catch(() => undefined);
}

/** Watch the page and hide the launch screen when it has drawn. Returns the
 *  function that stops watching. */
export function watchLaunchScreen(doc: Document, win: Window): () => void {
  const root = doc.documentElement;
  if (hidden || !inAppWithLaunchScreen()) {
    delete root.dataset.iphoneLaunching;
    return () => undefined;
  }
  if (root.hasAttribute("data-iphone-launching")) root.dataset.iphoneLaunching = "waiting";
  let frame = 0;
  let stopped = false;
  const stop = () => {
    stopped = true;
    observer.disconnect();
    win.clearTimeout(limit);
    if (frame) win.cancelAnimationFrame(frame);
  };
  const reveal = () => {
    delete root.dataset.iphoneLaunching;
    hideLaunchScreen();
    stop();
  };
  // After the next paint, so the page is on screen before the mark leaves.
  const check = () => {
    if (stopped || frame) return;
    frame = win.requestAnimationFrame(() => {
      frame = win.requestAnimationFrame(() => {
        frame = 0;
        if (stopped || !pageHasDrawn(doc)) return;
        reveal();
      });
    });
  };
  const observer = new MutationObserver(check);
  observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "disabled"] });
  const limit = win.setTimeout(reveal, WATCH_MS);
  check();
  return stop;
}

/** For tests. */
export function resetLaunchScreen(): void {
  hidden = false;
}
