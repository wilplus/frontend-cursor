import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { useContext, useEffect, useLayoutEffect, useId, useRef, useState, type RefObject } from "react";
import { readNativeFile, type NativeFileRange, type NativeFileReference } from "./nativeFile";
import { AppRequest } from "@/components/pwa/NativeAppMarker";
import "./chatSurface.css";

export type NativeBox = { x: number; y: number; width: number; height: number };
export type ChatAction = { id: string; action: string; value?: string; row?: string; revision?: number };
type Options = { id: string; kind: "rows" | "editor" | "mark" | "bar" | "search" | "button" | "inline"; box: NativeBox; model: object };
type ChatCapabilities = { buttons?: boolean; inlineControls?: boolean; documentPicker?: boolean; stagedAttachments?: boolean; anchoredMenus?: boolean };
type ChatSurfacePlugin = {
  capabilities(): Promise<ChatCapabilities>;
  pickAttachment(options: { accept: string }): Promise<{ cancelled: true } | (NativeFileReference & { name: string; lastModified: number })>;
  readAttachment(options: NativeFileRange): Promise<{ data: string }>;
  releaseAttachment(options: { path: string }): Promise<void>;
  present(options: Options): Promise<{ labelWidth?: number; labelHeight?: number } | void>;
  remove(options: { id: string }): Promise<void>;
  addListener(event: "action", handle: (event: ChatAction) => void): Promise<PluginListenerHandle>;
};
const plugin = registerPlugin<ChatSurfacePlugin>("ChatSurface");

function stillCurrent(active: boolean, generation: number, requestGeneration: number, last: string, next: string) {
  return active && generation === requestGeneration && last === next;
}

function applyPresented(
  element: HTMLElement,
  kind: string,
  size: { labelWidth?: number; labelHeight?: number } | void,
  current: boolean,
  inline: boolean,
) {
  if (kind === "button" && size && current) {
    if (size.labelWidth) element.style.setProperty("--iphone-label-width", size.labelWidth + "px");
    if (size.labelHeight) element.style.setProperty("--iphone-label-height", size.labelHeight + "px");
  }
  // The first acknowledgement owns the slot even if a newer draft or frame is in flight.
  if (current && !element.hasAttribute("data-native-present")) {
    element.setAttribute("data-native-present", kind);
    if (!inline) element.setAttribute("aria-hidden", "true");
  }
}
const emptyCapabilities: ChatCapabilities = {};
let capabilityRequest: Promise<ChatCapabilities> | undefined;
function chatCapabilities() {
  if (!hasIPhoneChat()) return Promise.resolve(emptyCapabilities);
  return capabilityRequest ??= plugin.capabilities().catch(() => emptyCapabilities);
}
export function useChatCapabilities(enabled: boolean) {
  const [capabilities, setCapabilities] = useState(emptyCapabilities);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void chatCapabilities().then(value => { if (active) setCapabilities(value); });
    return () => { active = false; };
  }, [enabled]);
  return enabled ? capabilities : emptyCapabilities;
}
/** Cancellation is a normal result. The picker token is released even after a failed read. */
export async function pickIPhoneChatFile(accept: string): Promise<File | null> {
  if (!hasIPhoneChat() || !(await chatCapabilities()).documentPicker) throw new Error("Picker unavailable");
  const picked = await plugin.pickAttachment({ accept });
  if ("cancelled" in picked) return null;
  try {
    const blob = await readNativeFile(picked, range => plugin.readAttachment(range));
    return new File([blob], picked.name, { type: picked.mimeType, lastModified: picked.lastModified });
  } finally {
    if (hasIPhoneChat()) void plugin.releaseAttachment({ path: picked.path }).catch(() => undefined);
  }
}
export function isIPhoneApp(): boolean {
  return typeof window !== "undefined" && Capacitor.getPlatform() === "ios";
}
export function hasIPhoneChat(): boolean {
  return isIPhoneApp() && Capacitor.isPluginAvailable("ChatSurface");
}
export function useIPhoneChat() {
  const initial = useContext(AppRequest);
  const [available, setAvailable] = useState(initial);
  useEffect(() => { if (!initial) setAvailable(isIPhoneApp()); }, [initial]);
  return initial || available;
}
export function boxOf(element: Element): NativeBox {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}
function exposed(element: HTMLElement, box: NativeBox, decorative: boolean) {
  if (!element.isConnected || element.closest("[hidden]") || !box.width || !box.height || document.hidden || element.parentElement?.closest("[data-native-present]")) return false;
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
  useLayoutEffect(() => {
    const element = ref.current;
    if (!enabled || !element || !hasIPhoneChat()) return;
    let active = true;
    let last = "";
    let presented = false;
    let generation = 0;
    let stop: (() => void) | undefined;
    const inline = kind === "inline";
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
        if (!inline) {
          if (originalAria === null) element.removeAttribute("aria-hidden"); else element.setAttribute("aria-hidden", originalAria);
        }
      }
    };
    const update = () => {
      if (!active || element.closest("[data-iphone-preview]")) return;
      const box = boxOf(element);
      const data = hasIPhoneChat() && exposed(element, box, kind === "mark") ? latest.current.model() : null;
      if (!data) { if (last) { last = ""; remove(); } return; }
      const next = JSON.stringify([window.location.href, box, data]);
      if (next === last) return;
      last = next;
      presented = true;
      const requestGeneration = generation;
      void plugin.present({ id, kind, box, model: data }).then(size => {
        applyPresented(element, kind, size, stillCurrent(active, generation, requestGeneration, last, next), inline);
      }).catch(() => { if (stillCurrent(active, generation, requestGeneration, last, next)) { last = ""; remove(); } });
    };
    const subscription = kind === "mark" || inline ? undefined : listenToChat(id, event => {
      if (presented && element.isConnected && !element.closest("[hidden]")) latest.current.onAction?.(event);
    });
    const start = async () => {
      if (kind === "button" && !(await chatCapabilities()).buttons) return;
      if (inline && !(await chatCapabilities()).inlineControls) return;
      if (!active) return;
      if (!inline || typeof IntersectionObserver === "undefined") {
        stop = watch(update, element);
        return;
      }
      let unwatch: (() => void) | undefined;
      const observer = new IntersectionObserver(([entry]) => {
        if (!active) return;
        if (entry?.isIntersecting) {
          unwatch ??= watch(update, element);
        } else {
          unwatch?.();
          unwatch = undefined;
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
