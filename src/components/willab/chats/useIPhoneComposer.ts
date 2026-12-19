import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { useChatSurface } from "@/lib/phone/chatSurface";
import { useWorkspaceSidebar } from "./ChatWorkspace";
import type { ComposerRecording } from "./ChatComposer";

type Options = {
  enabled: boolean; fallback: readonly unknown[]; text: string; placeholder?: string; label?: string; sendLabel?: string;
  copy: { send: string; message: string; discard: string }; submitting: boolean; busy?: boolean;
  canType: boolean; maxLength?: number; recording?: ComposerRecording;
  fileOptions: { id: string; title: string; symbol: string }[];
  stagedFile: boolean;
  selectFile: (id: string) => void;
  setText: (text: string) => void; submit: () => Promise<void>;
};
function surfaceOn(options: Options, sidebar: ReturnType<typeof useWorkspaceSidebar>) {
  return Boolean(options.enabled && sidebar?.iphone && sidebar.threadVisible !== false && !options.fallback.some(Boolean));
}

function surfaceBlocked(node: HTMLFormElement | null) {
  if (!node) return true;
  if (node.querySelector('[aria-expanded="true"]:not([data-chat-files])')) return true;
  return Boolean(document.querySelector('[role="dialog"], [aria-modal="true"]'));
}

function readSurface(node: HTMLFormElement | null, o: Options, revision: number) {
  if (surfaceBlocked(node) || !node) return null;
  const mic = node.querySelector<HTMLButtonElement>("[data-chat-mic]");
  const files = node.querySelector<HTMLButtonElement>("[data-chat-files]");
  if (!o.canType && !o.recording?.finishAndSend) return null;
  return {
    text: o.text, revision,
    placeholder: o.placeholder ?? o.copy.message,
    label: surfaceLabel(o),
    send: o.sendLabel ?? o.copy.send,
    discard: o.copy.discard,
    fileLabel: files?.getAttribute("aria-label"),
    files: buttonReady(files),
    fileOptions: o.fileOptions, stagedFile: o.stagedFile,
    micLabel: mic?.getAttribute("aria-label"),
    mic: buttonReady(mic),
    busy: Boolean(o.busy || o.submitting),
    maxLength: o.maxLength ?? -1,
    recording: Boolean(o.recording),
    levels: o.recording?.levels,
    elapsed: Math.floor((o.recording?.elapsedMs ?? 0) / 1000),
  };
}

function buttonReady(button: HTMLButtonElement | null) {
  return Boolean(button && !button.disabled);
}

function surfaceLabel(o: Options) {
  return o.label ?? o.placeholder ?? o.copy.message;
}

function applyKeyboard(root: HTMLElement, value: unknown, pinned: boolean, scroller: HTMLElement | undefined) {
  root.toggleAttribute("data-iphone-keyboard", Boolean(value));
  if (value) root.style.setProperty("--iphone-keyboard-space", Math.max(0, Number(value) - root.getBoundingClientRect().top) + "px");
  else root.style.removeProperty("--iphone-keyboard-space");
  if (pinned && scroller) requestAnimationFrame(() => { scroller.scrollTop = scroller.scrollHeight; });
}

function applySurfaceEvent(
  e: { action: string; value?: unknown; revision?: number },
  ctx: { form: HTMLFormElement | null; options: Options; revision: { current: number }; pinned: { current: boolean } },
) {
  const o = ctx.options;
  const root = ctx.form?.closest<HTMLElement>("[data-iphone-chat]");
  const scroller = Array.from(root?.querySelectorAll<HTMLElement>("[data-conversation-scroll]") ?? []).find(el => el.clientHeight > 0);
  if (e.action === "focus") { ctx.pinned.current = Boolean(scroller && scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 48); return; }
  if (e.action === "keyboard" && root) {
    applyKeyboard(root, e.value, ctx.pinned.current, scroller);
    return;
  }
  if (e.action === "change" || e.action === "send") {
    applyTypedSurface(e, ctx);
    return;
  }
  applyCaptureSurface(e, ctx);
}

function applyTypedSurface(
  e: { action: string; value?: unknown; revision?: number },
  ctx: { options: Options; revision: { current: number } },
) {
  const o = ctx.options;
  if (e.revision !== undefined && e.revision < ctx.revision.current) return;
  ctx.revision.current = e.revision ?? ctx.revision.current;
  if (typeof e.value === "string" && o.canType && e.value !== o.text) flushSync(() => o.setText(e.value as string));
  if (e.action === "send" && !o.busy) void o.submit();
}

function applyCaptureSurface(
  e: { action: string; value?: unknown },
  ctx: { form: HTMLFormElement | null; options: Options },
) {
  const o = ctx.options;
  if (e.action === "finish") o.recording?.finishAndSend?.();
  else if (e.action === "discard") o.recording?.discard?.();
  else if (e.action === "mic") ctx.form?.querySelector<HTMLButtonElement>("[data-chat-mic]")?.click();
  else if (e.action === "attachment" && typeof e.value === "string") o.selectFile(e.value);
  else if (e.action === "files") ctx.form?.querySelector<HTMLButtonElement>("[data-chat-files]")?.click();
}

export function useIPhoneComposer(options: Options) {
  const sidebar = useWorkspaceSidebar();
  const form = useRef<HTMLFormElement>(null);
  const revision = useRef(0);
  const pinned = useRef(false);
  useEffect(() => {
    revision.current = 0;
    const root = form.current?.closest<HTMLElement>("[data-iphone-chat]");
    return () => {
      root?.style.removeProperty("--iphone-keyboard-space");
      root?.removeAttribute("data-iphone-keyboard");
    };
  }, [sidebar?.scope, options.enabled]);
  const latest = useRef(options);
  latest.current = options;
  useChatSurface(form, "editor", surfaceOn(options, sidebar), () => readSurface(form.current, latest.current, revision.current), e => {
    applySurfaceEvent(e, {
      form: form.current, options: latest.current, revision, pinned,
    });
  }, sidebar?.scope);
  return form;
}
