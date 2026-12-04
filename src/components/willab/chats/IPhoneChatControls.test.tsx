// @vitest-environment jsdom
/*
STORY    A speaker sees one working control when iPhone chat switches between UIKit and the web view.
OUTCOME
  O1  A typed draft has one visible composer after the native field appears. Attachments and a native failure return the same draft to the web form.
  O2  A native thread button runs its existing action once and honours its disabled state.
PROVES   O1 -> shows one composer and returns the draft to the attachment menu and web fallback
         O2 -> routes a native thread button to its enabled web action
*/
import { readFileSync } from "node:fs";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ChatAction } from "@/lib/phone/chatSurface";
import ChatComposer from "./ChatComposer";
import { WorkspaceSidebar } from "./ChatWorkspace";
import IPhoneChatActionButton from "./IPhoneChatActionButton";

const bridge = vi.hoisted(() => ({
  present: vi.fn<(options: { id: string; kind: string; model: { text?: string } }) => Promise<void>>(),
  remove: vi.fn().mockResolvedValue(undefined),
  capabilities: vi.fn().mockResolvedValue({ buttons: true }),
  addListener: vi.fn<(name: string, handler: (event: ChatAction) => void) => Promise<{ remove(): void }>>(),
}));
vi.mock("@capacitor/core", () => ({
  Capacitor: { getPlatform: () => "ios", isPluginAvailable: () => true, isNativePlatform: () => true },
  registerPlugin: () => bridge,
}));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let frame: FrameRequestCallback | undefined;
let deliver: (action: ChatAction) => void;
const styles = readFileSync("src/lib/phone/chatSurface.css", "utf8");

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("requestAnimationFrame", (update: FrameRequestCallback) => { frame = update; return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => { frame = undefined; });
  bridge.present.mockReset().mockResolvedValue(undefined);
  bridge.addListener.mockImplementation(async (_, handler) => { deliver = handler; return { remove() {} }; });
  host = document.createElement("div");
  document.body.appendChild(host);
  const sheet = document.createElement("style");
  sheet.textContent = styles;
  document.head.appendChild(sheet);
  root = createRoot(host);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 50, 180, 52));
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () =>
    host.querySelector("[data-chat-composer], [data-iphone-chat-action]") });
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.head.querySelector("style:last-of-type")?.remove();
  Reflect.deleteProperty(document, "elementFromPoint");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const draw = (child: ReactNode) => act(async () => root.render(child));
const paint = () => act(async () => { const update = frame; frame = undefined; update?.(0); });

it("shows one composer and returns the draft to the attachment menu and web fallback", async () => {
  let acknowledge!: () => void;
  let acknowledgeEdit!: () => void;
  bridge.present.mockImplementationOnce(() => new Promise(resolve => { acknowledge = resolve; }));
  bridge.present.mockImplementationOnce(() => new Promise(resolve => { acknowledgeEdit = resolve; }));
  const pick = vi.fn();
  const send = vi.fn().mockResolvedValue(true);
  await draw(<WorkspaceSidebar.Provider value={{ iphone: true, needsSpace: false, show: () => {} }}>
    <ChatComposer phoneChat initialValue="Draft" onSend={send} files={[{ label: "Presentation", open: pick }]} />
  </WorkspaceSidebar.Provider>);
  await paint();
  const form = host.querySelector("form")!;
  const field = host.querySelector("textarea")!;
  const id = bridge.present.mock.calls[0][0].id;
  expect(getComputedStyle(field).visibility).toBe("visible");
  await act(async () => { deliver({ id, action: "change", value: "Edited draft", revision: 1 }); });
  await paint();
  expect(bridge.present.mock.calls[1][0].model.text).toBe("Edited draft");
  await act(async () => acknowledge());
  expect(getComputedStyle(form).opacity).toBe("0");
  expect(getComputedStyle(field).visibility).toBe("hidden");
  expect(form.getAttribute("aria-hidden")).toBe("true");
  await act(async () => { deliver({ id, action: "files" }); });
  await paint();
  await act(async () => acknowledgeEdit());
  expect(getComputedStyle(field).visibility).toBe("visible");
  expect(field.value).toBe("Edited draft");
  expect(form.hasAttribute("aria-hidden")).toBe(false);
  bridge.present.mockRejectedValue(new Error("Native view unavailable"));
  const choice = Array.from(form.querySelectorAll("button")).find(el => el.textContent === "Presentation")!;
  await act(async () => choice.click());
  await paint();
  expect(pick).toHaveBeenCalledOnce();
  expect(getComputedStyle(field).visibility).toBe("visible");
  await act(async () => form.querySelector<HTMLButtonElement>("[data-chat-send]")!.click());
  expect(send.mock.calls).toEqual([["Edited draft"]]);
});

it("routes a native thread button to its enabled web action", async () => {
  const page = vi.fn();
  const control = (held: boolean) => <IPhoneChatActionButton type="button" actionStyle="history" disabled={held} onClick={page}>Earlier messages</IPhoneChatActionButton>;
  await draw(control(false));
  await paint();
  const id = bridge.present.mock.calls[0][0].id;
  expect(getComputedStyle(host.querySelector("button")!).visibility).toBe("hidden");
  await act(async () => { window.dispatchEvent(new Event("willabChatSurfacesReset")); });
  expect(getComputedStyle(host.querySelector("button")!).visibility).toBe("visible");
  await paint();
  expect(getComputedStyle(host.querySelector("button")!).visibility).toBe("hidden");
  await act(async () => { deliver({ id, action: "press" }); });
  await draw(control(true));
  await paint();
  await act(async () => { deliver({ id, action: "press" }); });
  expect(page).toHaveBeenCalledOnce();
});
