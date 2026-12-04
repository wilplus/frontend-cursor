import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { useEffect, useId, useRef, useState, type RefObject } from "react";

export type NativeBox = { x: number; y: number; width: number; height: number };
export type ChatAction = { id: string; action: string; value?: string; row?: string; revision?: number };
type Options = { id: string; kind: "rows" | "editor" | "mark" | "bar" | "search"; box: NativeBox; model: object };
type ChatSurfacePlugin = {
  present(options: Options): Promise<void>;
  remove(options: { id: string }): Promise<void>;
  addListener(event: "action", handle: (event: ChatAction) => void): Promise<PluginListenerHandle>;
};
const plugin = registerPlugin<ChatSurfacePlugin>("ChatSurface");
export function hasIPhoneChat(): boolean {
  return typeof window !== "undefined" && Capacitor.getPlatform() === "ios" && Capacitor.isPluginAvailable("ChatSurface");
}
export function useIPhoneChat() {
  const [available, setAvailable] = useState(false);
  useEffect(() => { setAvailable(hasIPhoneChat()); }, []);
  return available;
}
export function boxOf(element: Element): NativeBox {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}
function exposed(element: HTMLElement, box: NativeBox, decorative: boolean) {
  if (!element.isConnected || !box.width || !box.height || document.hidden) return false;
  const x = box.x + box.width / 2;
  const top = Math.max(box.y + 2, 1);
  const bottom = Math.min(box.y + box.height - 2, window.innerHeight - 1);
  if (bottom < top) return false;
  return [top, (top + bottom) / 2, bottom].every(y => {
    const hit = document.elementFromPoint(x, y);
    return element.contains(hit) || (decorative && hit?.contains(element));
  });
}

// Capacitor broadcasts an action to every JS listener. Share one bridge
// subscription and deliver each tap, keystroke or scroll only to its control.
const actions = new Map<string, (event: ChatAction) => void>();
let actionSubscription: Promise<PluginListenerHandle> | undefined;
function listenToChat(id: string, handler: (event: ChatAction) => void) {
  actions.set(id, handler);
  if (!actionSubscription) {
    const started: Promise<PluginListenerHandle> = plugin.addListener("action", event => {
      if (actionSubscription === started) actions.get(event.id)?.(event);
    });
    actionSubscription = started;
    void started.catch(() => { if (actionSubscription === started) actionSubscription = undefined; });
  }
  const ready = actionSubscription;
  return { ready, dispose() {
    if (actions.get(id) === handler) actions.delete(id);
    if (!actions.size && actionSubscription === ready) {
      actionSubscription = undefined;
      void ready.then(handle => handle.remove()).catch(() => undefined);
    }
  } };
}

const updates = new Set<() => void>();
let frame = 0;
let release: (() => void) | undefined;
export function refreshChatSurfaces() {
  if (!frame && updates.size) frame = requestAnimationFrame(() => { frame = 0; updates.forEach(fn => fn()); });
}
function watch(update: () => void, node: HTMLElement) {
  updates.add(update);
  const resize = new ResizeObserver(refreshChatSurfaces);
  resize.observe(node);
  if (!release) {
    const observer = new MutationObserver(refreshChatSurfaces);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true });
    const events = ["scroll", "resize", "animationend", "transitionend", "visibilitychange"];
    events.forEach(e => window.addEventListener(e, refreshChatSurfaces, true));
    window.visualViewport?.addEventListener("resize", refreshChatSurfaces);
    release = () => {
      observer.disconnect();
      events.forEach(e => window.removeEventListener(e, refreshChatSurfaces, true));
      window.visualViewport?.removeEventListener("resize", refreshChatSurfaces);
    };
  }
  refreshChatSurfaces();
  return () => {
    resize.disconnect(); updates.delete(update);
    if (!updates.size) { release?.(); release = undefined; cancelAnimationFrame(frame); frame = 0; }
  };
}

export function useChatSurface<T extends HTMLElement>(ref: RefObject<T | null>, kind: Options["kind"], enabled: boolean,
  model: () => object | null, onAction?: (event: ChatAction) => void, scope = "") {
  const key = useId();
  const id = key + scope;
  const latest = useRef({ model, onAction });
  latest.current = { model, onAction };
  useEffect(() => { refreshChatSurfaces(); });
  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element || !hasIPhoneChat()) return;
    let active = true;
    let last = "";
    let presented = false;
    let stop: (() => void) | undefined;
    const originalAria = element.getAttribute("aria-hidden");
    const remove = () => {
      if (presented) {
        presented = false;
        if (kind === "editor") latest.current.onAction?.({ id, action: "keyboard", value: "" });
        if (hasIPhoneChat()) void plugin.remove({ id }).catch(() => undefined);
      }
      if (element.hasAttribute("data-native-present")) {
        element.removeAttribute("data-native-present");
        if (originalAria === null) element.removeAttribute("aria-hidden"); else element.setAttribute("aria-hidden", originalAria);
      }
    };
    const update = () => {
      if (!active || !hasIPhoneChat()) return;
      const box = boxOf(element);
      const data = exposed(element, box, kind === "mark") ? latest.current.model() : null;
      if (!data) { if (last) { last = ""; remove(); } return; }
      const next = JSON.stringify([box, data]);
      if (next === last) return;
      last = next;
      presented = true;
      void plugin.present({ id, kind, box, model: data }).then(() => {
        if (active && last === next && !element.hasAttribute("data-native-present")) {
          element.setAttribute("data-native-present", "");
          element.setAttribute("aria-hidden", "true");
        }
      }).catch(() => { if (active && last === next) { last = ""; remove(); } });
    };
    const subscription = kind === "mark" ? undefined : listenToChat(id, event => {
      if (presented && element.isConnected && !element.closest("[hidden]")) latest.current.onAction?.(event);
    });
    const start = () => { if (active) stop = watch(update, element); };
    if (subscription) void subscription.ready.then(start).catch(() => undefined);
    else start();
    const leave = () => { last = ""; remove(); };
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", refreshChatSurfaces);
    return () => {
      active = false; stop?.(); subscription?.dispose(); remove();
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", refreshChatSurfaces);
    };
  }, [enabled, id, kind, ref]);
}
