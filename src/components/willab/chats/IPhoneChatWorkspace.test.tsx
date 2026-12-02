// @vitest-environment jsdom
/*
STORY    A speaker can switch between personal chats on iPhone and return to the flat list.
OUTCOME
  O1  A successful open shows the selected thread even when its screen key is shared. Back restores the list.
PROVES   O1 -> opens another personal chat even when its screen key is the same and Back restores the list
*/
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import UiLocaleProvider from "@/components/ui/UiLocaleProvider";
import IPhoneChatWorkspace from "./IPhoneChatWorkspace";

vi.mock("@/hooks/useAppMenuData", () => ({ useAppMenuData: () => ({ userName: "Ada" }) }));
vi.mock("@/components/dashboard/DashboardHeader", () => ({ DashboardAccountMenu: () => null }));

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
