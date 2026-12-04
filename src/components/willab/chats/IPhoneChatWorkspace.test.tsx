// @vitest-environment jsdom
/*
STORY    A speaker can switch between personal chats on iPhone and return to the flat list.
OUTCOME
  O1  A successful open shows the selected thread even when its screen key is shared. Back restores the list.
  O2  Opening the keyboard reserves space once. A failed send keeps the latest native draft available for retry.
  O3  Profile opens the account actions directly above Language.
PROVES   O1 -> opens another personal chat even when its screen key is the same and Back restores the list
         O2 -> keeps the native draft visible above the keyboard and sends its final edit
         O3 -> opens the account actions above Language without a second menu
*/
import { act } from "react";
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
    if (kind === "editor") input.action = enabled ? action : undefined;
  },
}));

const { logout } = vi.hoisted(() => ({ logout: vi.fn() }));
vi.mock("@/hooks/useAppMenuData", () => ({ useAppMenuData: () => ({
  authState: "signed_in", userName: "Ada", userEmail: "ada@example.com", tokensLabel: "100",
  productMenu: [{ product: "voice", href: "/voice-album", label: "Voice" }],
  lifeMenu: [{ key: "community", href: "https://example.com/community", label: "Community", external: true }],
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
      <div>Conversation history</div>
    </IPhoneChatWorkspace>
  </UiLocaleProvider>));
  try {
    await render(0);
    const list = host.querySelector<HTMLElement>("[data-iphone-list]")!;
    expect(list.hidden).toBe(false);
    expect(list.querySelector("h1")).toBeNull();
    await render(1);
    expect(list.hidden).toBe(true);
    const back = host.querySelector<HTMLButtonElement>(".iphone-thread-nav .iphone-back")!;
    await act(async () => back.click());
    expect(list.hidden).toBe(false);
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
      "/profile", "/account/data-consent", "/dashboard/pricing", "/voice-album", "https://example.com/community",
      "/about", "/blog", "/terms",
    ]);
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
