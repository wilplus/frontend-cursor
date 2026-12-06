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
  useChatSurface(form, "editor", Boolean(options.enabled && sidebar?.iphone && sidebar.threadVisible !== false && !options.fallback.some(Boolean)), () => {
    const node = form.current;
    if (!node || node.querySelector('[aria-expanded="true"]:not([data-chat-files])') || document.querySelector('[role="dialog"], [aria-modal="true"]')) return null;
    const mic = node.querySelector<HTMLButtonElement>("[data-chat-mic]");
    const files = node.querySelector<HTMLButtonElement>("[data-chat-files]");
    const o = latest.current;
    if (!o.canType && !o.recording?.finishAndSend) return null;
    return { text: o.text, revision: revision.current, placeholder: o.placeholder ?? o.copy.message, label: o.label ?? o.placeholder ?? o.copy.message,
      send: o.sendLabel ?? o.copy.send, discard: o.copy.discard, fileLabel: files?.getAttribute("aria-label"), files: Boolean(files && !files.disabled),
      fileOptions: o.fileOptions, stagedFile: o.stagedFile,
      micLabel: mic?.getAttribute("aria-label"), mic: Boolean(mic && !mic.disabled), busy: Boolean(o.busy || o.submitting),
      maxLength: o.maxLength ?? -1, recording: Boolean(o.recording), levels: o.recording?.levels, elapsed: Math.floor((o.recording?.elapsedMs ?? 0) / 1000) };
  }, e => {
    const o = latest.current;
    const root = form.current?.closest<HTMLElement>("[data-iphone-chat]");
    const scroller = Array.from(root?.querySelectorAll<HTMLElement>("[data-conversation-scroll]") ?? []).find(el => el.clientHeight > 0);
    if (e.action === "focus") { pinned.current = Boolean(scroller && scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 48); return; }
    if (e.action === "keyboard" && root) {
      root.toggleAttribute("data-iphone-keyboard", Boolean(e.value));
      if (e.value) root.style.setProperty("--iphone-keyboard-space", Math.max(0, Number(e.value) - root.getBoundingClientRect().top) + "px");
      else root.style.removeProperty("--iphone-keyboard-space");
      if (pinned.current && scroller) requestAnimationFrame(() => { scroller.scrollTop = scroller.scrollHeight; });
      return;
    }
    if (e.action === "change" || e.action === "send") {
      if (e.revision !== undefined && e.revision < revision.current) return;
      revision.current = e.revision ?? revision.current;
      if (typeof e.value === "string" && o.canType && e.value !== o.text) flushSync(() => o.setText(e.value!));
      if (e.action === "send" && !latest.current.busy) void latest.current.submit();
    } else if (e.action === "finish") o.recording?.finishAndSend?.();
    else if (e.action === "discard") o.recording?.discard?.();
    else if (e.action === "mic") form.current?.querySelector<HTMLButtonElement>("[data-chat-mic]")?.click();
    else if (e.action === "attachment" && typeof e.value === "string") o.selectFile(e.value);
    else if (e.action === "files") form.current?.querySelector<HTMLButtonElement>("[data-chat-files]")?.click();
  }, sidebar?.scope);
  return form;
}
