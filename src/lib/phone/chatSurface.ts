import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { readNativeFile, type NativeFileRange, type NativeFileReference } from "./nativeFile";
import "./chatSurface.css";

export type NativeBox = { x: number; y: number; width: number; height: number };
export type ChatAction = { id: string; action: string; value?: string; row?: string; revision?: number };
type Options = { id: string; kind: "rows" | "editor" | "mark" | "bar" | "search" | "button" | "inline"; box: NativeBox; model: object };
type ChatSurfacePlugin = {
  capabilities(): Promise<{ buttons?: boolean; inlineControls?: boolean; documentPicker?: boolean }>;
  pickAttachment(options: { accept: string }): Promise<{ cancelled: true } | (NativeFileReference & { name: string; lastModified: number })>;
  readAttachment(options: NativeFileRange): Promise<{ data: string }>;
  releaseAttachment(options: { path: string }): Promise<void>;
  present(options: Options): Promise<void>;
  remove(options: { id: string }): Promise<void>;
  addListener(event: "action", handle: (event: ChatAction) => void): Promise<PluginListenerHandle>;
};
const plugin = registerPlugin<ChatSurfacePlugin>("ChatSurface");
let capabilities: ReturnType<ChatSurfacePlugin["capabilities"]> | undefined;
function chatCapabilities(): ReturnType<ChatSurfacePlugin["capabilities"]> {
  return capabilities ??= plugin.capabilities().catch(() => ({}));
}
export function isIPhoneApp(): boolean {
  return typeof window !== "undefined" && Capacitor.getPlatform() === "ios";
}
export function hasIPhoneChat(): boolean {
  return isIPhoneApp() && Capacitor.isPluginAvailable("ChatSurface");
}
/** Undefined lets an older shell show the web choices. Null is a user cancellation. */
export async function pickIPhoneChatFile(accept = ""): Promise<File | null | undefined> {
  if (!hasIPhoneChat() || !(await chatCapabilities()).documentPicker) return undefined;
  const picked = await plugin.pickAttachment({ accept });
  if ("cancelled" in picked) return null;
  try {
    const blob = await readNativeFile(picked, range => plugin.readAttachment(range));
    if (blob.size !== picked.bytes) throw new Error("Incomplete attachment");
    return new File([blob], picked.name, { type: picked.mimeType, lastModified: picked.lastModified });
  } finally {
    void plugin.releaseAttachment({ path: picked.path }).catch(() => undefined);
  }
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
  if (!element.isConnected || !box.width || !box.height || document.hidden || element.parentElement?.closest("[data-native-present]")) return false;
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
    const events = ["pointerdown", "pointerup", "pointercancel", "scroll", "resize", "animationend", "transitionend", "visibilitychange", "popstate", "hashchange"];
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
    let generation = 0;
    let stop: (() => void) | undefined;
    const decorative = kind === "inline";
    const originalAria = element.getAttribute("aria-hidden");
    const remove = (nativeAlreadyRemoved = false) => {
      generation++;
      if (presented) {
        presented = false;
        if (kind === "editor") latest.current.onAction?.({ id, action: "keyboard", value: "" });
        if (!nativeAlreadyRemoved && hasIPhoneChat()) void plugin.remove({ id }).catch(() => undefined);
      }
      if (element.hasAttribute("data-native-present")) {
        element.removeAttribute("data-native-present");
        if (!decorative) {
          if (originalAria === null) element.removeAttribute("aria-hidden"); else element.setAttribute("aria-hidden", originalAria);
        }
      }
    };
    const update = () => {
      if (!active) return;
      const box = boxOf(element);
      const data = hasIPhoneChat() && exposed(element, box, kind === "mark") ? latest.current.model() : null;
      if (!data) { if (last) { last = ""; remove(); } return; }
      const next = JSON.stringify([window.location.href, box, data]);
      if (next === last) return;
      last = next;
      presented = true;
      const requestGeneration = generation;
      void plugin.present({ id, kind, box, model: data }).then(() => {
        // The first acknowledgement owns the slot even if a newer draft or frame is in flight.
        if (active && generation === requestGeneration && !element.hasAttribute("data-native-present")) {
          element.setAttribute("data-native-present", kind);
          if (!decorative) element.setAttribute("aria-hidden", "true");
        }
      }).catch(() => { if (active && generation === requestGeneration && last === next) { last = ""; remove(); } });
    };
    const subscription = kind === "mark" || decorative ? undefined : listenToChat(id, event => {
      if (presented && element.isConnected && !element.closest("[hidden]")) latest.current.onAction?.(event);
    });
    const start = async () => {
      if (kind === "button" && !(await chatCapabilities()).buttons) return;
      if (decorative && !(await chatCapabilities()).inlineControls) return;
      if (!active) return;
      if (!decorative || typeof IntersectionObserver === "undefined") {
        stop = watch(update, element);
        return;
      }
      // Only visible actions need native views or geometry updates in a long chat.
      let unwatch: (() => void) | undefined;
      const observer = new IntersectionObserver(([entry]) => {
        if (!active) return;
        if (entry?.isIntersecting) {
          unwatch ??= watch(update, element);
        } else {
          unwatch?.(); unwatch = undefined;
          if (last) { last = ""; remove(); }
        }
      });
      observer.observe(element);
      stop = () => { observer.disconnect(); unwatch?.(); };
    };
    if (subscription) void subscription.ready.then(start).catch(() => undefined);
    else start();
    const leave = () => { last = ""; remove(); };
    const reset = () => { last = ""; remove(true); refreshChatSurfaces(); };
    window.addEventListener("willabChatSurfacesReset", reset);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", refreshChatSurfaces);
    return () => {
      active = false; stop?.(); subscription?.dispose(); remove();
      window.removeEventListener("willabChatSurfacesReset", reset);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", refreshChatSurfaces);
    };
  }, [enabled, id, kind, ref]);
}
