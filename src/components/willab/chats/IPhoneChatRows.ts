import { activateRowCommand } from "../ProjectRowMenu";
import { useRef } from "react";
import { boxOf, refreshChatSurfaces, useChatCapabilities, useChatSurface } from "@/lib/phone/chatSurface";

export function useIPhoneChatRows(enabled: boolean) {
  const ref = useRef<HTMLElement>(null);
  const capabilities = useChatCapabilities(enabled);
  useChatSurface(ref, "rows", Boolean(enabled && capabilities.anchoredMenus), () => {
    const nav = ref.current;
    if (!nav || nav.querySelector("input, [role=status], [role=alert], [data-chat-list-error]") ||
        document.querySelector('[role="menu"], [role="dialog"], [aria-modal="true"]')) return null;
    const frame = boxOf(nav);
    const rows = Array.from(nav.querySelectorAll<HTMLButtonElement>("[data-chat-row]"), button => {
      const row = button.closest("[data-home-row]");
      const trigger = row?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]');
      const icon = button.firstElementChild;
      const rect = icon ? boxOf(icon) : null;
      const visible = rect && rect.y >= frame.y && rect.y + rect.height <= frame.y + frame.height;
      return { id: button.dataset.chatRow, title: button.title, disabled: button.disabled,
        subtitle: button.querySelector("span.block.text-xs")?.textContent ?? "",
        more: trigger?.getAttribute("aria-label") ?? "", menu: JSON.parse(trigger?.dataset.chatRowMenu ?? "[]"),
        icon: visible ? rect : null, face: icon ? [button.title, icon.getAttribute("style"), icon.textContent,
          icon.querySelector("canvas")?.className, icon.querySelector("img")?.src.slice(-64),
          icon.tagName === "IMG" ? (icon as HTMLImageElement).src.slice(-64) : "", document.documentElement.className].join("|") : "" };
    });
    return { rows, offset: nav.scrollTop };
  }, event => {
    const nav = ref.current;
    if (!nav) return;
    if (event.action === "scroll") {
      nav.scrollTop = Number(event.value) || 0;
      refreshChatSurfaces();
      return;
    }
    const row = Array.from(nav.querySelectorAll<HTMLElement>("[data-home-row]")).find(el => el.dataset.homeRow === event.row);
    if (event.action === "rowAction") {
      const trigger = row?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]');
      if (trigger && event.value) activateRowCommand(trigger, event.value);
      return;
    }
    if (event.action !== "open" && event.action !== "options") return;
    const button = row?.querySelector<HTMLButtonElement>(event.action === "options" ? '[aria-haspopup="menu"]' : "[data-chat-row]");
    if (button && !button.disabled) button.click();
  });
  return ref;
}
