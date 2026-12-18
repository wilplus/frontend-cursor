// @vitest-environment jsdom
/*
STORY    A student types in the chat and gets the one reply, and New chat stays.
OUTCOME
  O1  A typed message shows the reply in a normal bubble.
  O2  New chat adds another chat.
*/
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/dashboard/DashboardHeader", () => ({ default: () => null }));
vi.mock("@/components/willab/chats/ChatWorkspace", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/willab/chats/ChatWorkspace")>();
  return {
    ...actual,
    default: ({ sidebar, children }: { sidebar: React.ReactNode; children: React.ReactNode }) => <div>{sidebar}{children}</div>,
  };
});

import MvpChat from "./MvpChat";

afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ""; });

describe("the chat frame", () => {
  it("answers a typed message with the one reply", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      answer: "You can record, and you get a trembling result.",
    }))));
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => { root.render(<MvpChat />); });
    const field = host.querySelector("textarea")!;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
      setter.call(field, "hello");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => { host.querySelector("form")!.requestSubmit(); });
    await act(async () => { await Promise.resolve(); });
    expect(host.textContent).toContain("You can record, and you get a trembling result.");
  });

  it("keeps New chat", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => { root.render(<MvpChat />); });
    await act(async () => { host.querySelector<HTMLButtonElement>("[data-new-chat]")!.click(); });
    expect(host.textContent).toContain("New chat 2");
  });
});
