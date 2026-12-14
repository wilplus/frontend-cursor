// @vitest-environment jsdom
/*
STORY    A speaker can switch between personal chats on iPhone and return to the flat list.
OUTCOME
  O1  A successful open shows the selected thread even when its screen key is shared. Back restores the list.
  O2  Opening the keyboard reserves space once. A failed send keeps the latest native draft available for retry.
  O3  Profile opens the account actions directly above Language.
  O4  Search keeps local matches available while history loads and focuses the selected language controls.
  O5  In the original iPhone shell a background touch keeps the draft and Back moves the whole chat once.
PROVES   O1 -> opens another personal chat even when its screen key is the same and Back restores the list
         O2 -> keeps the native draft visible above the keyboard and sends its final edit
         O3 -> opens the account actions above Language without a second menu
         O4 -> shows local results during a slow search and takes Language to its choices
         O5 -> dismisses the web keyboard and returns one complete page in the original iPhone shell
*/
import { act } from "react";
import { Capacitor } from "@capacitor/core";
import { noteSwipeBack } from "@/lib/phone/swipeBack";
import NativeKeyboard from "@/components/pwa/NativeKeyboard";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import UiLocaleProvider from "@/components/ui/UiLocaleProvider";
import IPhoneChatWorkspace from "./IPhoneChatWorkspace";
import { WorkspaceSidebar } from "./ChatWorkspace";
import ChatComposer from "./ChatComposer";
import type { ChatAction } from "@/lib/phone/chatSurface";

const input = vi.hoisted(() => ({ action: undefined as ((event: ChatAction) => void) | undefined }));
vi.mock("@/lib/phone/chatSurface", async (original) => ({
  ...await original<typeof import("@/lib/phone/chatSurface")>(),
  useChatSurface: (_ref: unknown, kind: string, enabled: boolean, _model: unknown, action?: (event: ChatAction) => void) => {
    if (kind === "editor" || kind === "search") input.action = enabled ? action : undefined;
  },
}));

const historySearch = vi.hoisted(() => vi.fn());
vi.mock("@/services/api/chatMessageSearch", () => ({ searchChatMessages: historySearch }));

const { logout } = vi.hoisted(() => ({ logout: vi.fn() }));
vi.mock("@/hooks/useAppMenuData", () => ({ useAppMenuData: () => ({
  authState: "signed_in", userName: "Ada", userEmail: "ada@example.com", tokensLabel: "100",
  logout, loggingOut: false,
}) }));
vi.mock("next/navigation", async original => ({ ...await original<typeof import("next/navigation")>(), usePathname: () => "/chat" }));
vi.mock("@/lib/auth/nativeSignIn", async original => ({ ...await original<typeof import("@/lib/auth/nativeSignIn")>(), isNativeApp: () => true }));

it("opens another personal chat even when its screen key is the same and Back restores the list", async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const render = (opened: number) => act(async () => root.render(<UiLocaleProvider initialLocale="en">
    <IPhoneChatWorkspace sidebar={<button>My conversation</button>} viewKey="coach" opened={opened}>
      <ChatComposer phoneChat onSend={async () => true} />
    </IPhoneChatWorkspace>
  </UiLocaleProvider>));
  try {
    await render(0);
    const list = host.querySelector<HTMLElement>("[data-iphone-list]")!;
    expect(list.hidden).toBe(false);
    expect(input.action).toBeUndefined();
    expect(list.querySelector("h1")).toBeNull();
    await render(1);
    expect(list.hidden).toBe(true);
    expect(input.action).toBeTypeOf("function");
    const back = host.querySelector<HTMLButtonElement>(".iphone-thread-nav .iphone-back")!;
    await act(async () => back.click());
    expect(list.hidden).toBe(false);
    expect(input.action).toBeUndefined();
    await render(2);
    expect(list.hidden).toBe(true);
    expect(host.querySelector<HTMLElement>("[data-chat-main]")!.hidden).toBe(false);
  } finally { act(() => root.unmount()); host.remove(); }
});


it("opens the account actions above Language without a second menu", async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<UiLocaleProvider initialLocale="en">
      <IPhoneChatWorkspace sidebar={null} viewKey="coach"><div>Conversation</div></IPhoneChatWorkspace>
    </UiLocaleProvider>));
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Profile"]')!.click());
    const panel = host.querySelector<HTMLElement>(".iphone-panel")!;
    expect(panel.querySelector('[aria-label="Open menu"]')).toBeNull();
    const language = panel.querySelector('[role="group"][aria-label="Language"]')!;
    const links = Array.from(panel.querySelectorAll("a[href]"));
    expect(links.map(link => link.getAttribute("href"))).toEqual([
      "/account/data-consent", "/dashboard/pricing",
      "/about", "/blog", "/privacy",
    ]);
    expect(links.find(link => link.textContent === "Privacy")?.getAttribute("href")).toBe("/privacy");
    const signOut = Array.from(panel.querySelectorAll("button")).find(button => button.textContent === "Sign out")!;
    for (const action of [...links, signOut]) {
      expect(action.compareDocumentPosition(language) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    await act(async () => signOut.click());
    expect(logout).toHaveBeenCalledOnce();
  } finally { act(() => root.unmount()); host.remove(); }
});

it("keeps the native draft visible above the keyboard and sends its final edit", async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  host.setAttribute("data-iphone-chat", "");
  document.body.appendChild(host);
  const root = createRoot(host);
  const send = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  const deliver = (action: string, value: string, revision = 0) => {
    if (!input.action) throw Error("The native editor was not connected");
    input.action({ id: "composer", action, value, revision });
  };
  try {
    await act(async () => root.render(<WorkspaceSidebar.Provider value={{ iphone: true, needsSpace: false, show: () => undefined, scope: "own" }}>
      <ChatComposer phoneChat onSend={send}/>
    </WorkspaceSidebar.Provider>));
    act(() => deliver("keyboard", "420"));
    expect(host.style.getPropertyValue("--iphone-keyboard-space")).toBe("420px");
    act(() => deliver("change", "First line", 1));
    const text = "First line\nSecond line";
    await act(async () => deliver("send", text, 2));
    expect(send.mock.calls).toEqual([[text]]);
    expect(host.querySelector("textarea")?.value).toBe(text);
    await act(async () => deliver("send", text, 2));
    expect(send.mock.calls).toEqual([[text], [text]]);
    expect(host.querySelector("textarea")?.value).toBe("");
    act(() => deliver("keyboard", ""));
    expect(host.style.getPropertyValue("--iphone-keyboard-space")).toBe("");
  } finally { act(() => root.unmount()); host.remove(); }
});

it("shows local results during a slow search and takes Language to its choices", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let resolve!: (page: { hits: unknown[]; next_cursor: null }) => void;
  historySearch.mockImplementation(() => new Promise(r => { resolve = r; }));
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<UiLocaleProvider initialLocale="pl">
      <IPhoneChatWorkspace sidebar={<button data-chat-row="room" title="Język na spotkaniu">Język na spotkaniu</button>} viewKey="coach">
        <div>Conversation</div>
      </IPhoneChatWorkspace>
    </UiLocaleProvider>));
    await act(async () => host.querySelector<HTMLButtonElement>(".iphone-search-button")!.click());
    await act(async () => input.action!({ id: "search", action: "change", value: "język", revision: 1 }));
    const buttons = () => Array.from(host.querySelectorAll<HTMLButtonElement>(".iphone-panel button"));
    expect(buttons().some(b => b.textContent === "Język na spotkaniu")).toBe(true);
    await act(async () => vi.advanceTimersByTime(210));
    expect(historySearch).toHaveBeenCalledWith("język", null);
    expect(buttons().some(b => b.textContent === "Język")).toBe(true);
    await act(async () => resolve({ hits: [
      { id: "older", chat: "room", text: "starsza wiadomość" },
      { id: "from-cache", chat: "retired", text: "hidden archived words" },
    ], next_cursor: null }));
    expect(host.textContent).not.toContain("hidden archived words");
    expect(buttons().some(b => b.textContent?.includes("starsza wiadomość"))).toBe(true);
    await act(async () => buttons().find(b => b.textContent === "Język")!.click());
    expect(document.activeElement).toBe(host.querySelector('[role="group"][aria-label="Język"]'));
  } finally { act(() => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); }
});

it("dismisses the web keyboard and returns one complete page in the original iPhone shell", async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const platform = vi.spyOn(Capacitor, "getPlatform").mockReturnValue("ios");
  const plugins = vi.spyOn(Capacitor, "isPluginAvailable").mockReturnValue(false);
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const back = vi.spyOn(window.history, "back").mockImplementation(() => {
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  const touch = (target: HTMLElement, type: string, x: number, y = 80) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, { touches: type === "touchend" || type === "touchcancel" ? [] : [{ clientX: x, clientY: y }] });
    target.dispatchEvent(event);
  };
  vi.useFakeTimers();
  try {
    await act(async () => root.render(<UiLocaleProvider initialLocale="en">
      <NativeKeyboard />
      <IPhoneChatWorkspace sidebar={<button>My chat</button>} viewKey="project">
        <p>My message</p><textarea defaultValue="Unsent draft" />
      </IPhoneChatWorkspace>
    </UiLocaleProvider>));
    const thread = host.querySelector<HTMLElement>('[data-iphone-page="thread"]')!;
    const list = host.querySelector<HTMLElement>("[data-iphone-list]")!;
    const field = thread.querySelector("textarea")!;
    const message = thread.querySelector("p")!;
    expect(thread.querySelector(".iphone-back")).toBeTruthy();
    field.focus();
    message.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(document.activeElement).not.toBe(field);
    expect(field.value).toBe("Unsent draft");

    const drag = () => { touch(message, "touchstart", 3); touch(message, "touchmove", 400); };
    noteSwipeBack({ takeAtRisk: true });
    drag();
    expect(list.hasAttribute("data-back-underlay")).toBe(false);
    touch(message, "touchend", 400);
    noteSwipeBack({ takeAtRisk: false });
    touch(message, "touchstart", 3); touch(message, "touchmove", 10, 170);
    expect(list.hasAttribute("data-back-underlay")).toBe(false);

    drag();
    expect(list.hasAttribute("data-back-underlay")).toBe(true);
    expect(list.hasAttribute("inert")).toBe(true);
    touch(message, "touchcancel", 400);
    await act(async () => { vi.advanceTimersByTime(200); });
    expect(back).not.toHaveBeenCalled();
    expect(thread.hidden).toBe(false);
    drag();
    touch(message, "touchend", 400);
    await act(async () => { vi.advanceTimersByTime(200); });
    expect(back).toHaveBeenCalledTimes(1);
    expect(list.hidden).toBe(false);
    expect(list.hasAttribute("inert")).toBe(false);
    expect(thread.hidden).toBe(true);
    expect(field.value).toBe("Unsent draft");
    touch(list, "touchstart", 3); touch(list, "touchmove", 400); touch(list, "touchend", 400);
    vi.advanceTimersByTime(500);
    expect(back).toHaveBeenCalledTimes(1);
  } finally {
    noteSwipeBack({ takeAtRisk: false });
    act(() => root.unmount()); host.remove();
    vi.useRealTimers(); back.mockRestore(); platform.mockRestore(); plugins.mockRestore();
  }
});
