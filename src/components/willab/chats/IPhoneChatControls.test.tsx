// @vitest-environment jsdom
/*
STORY    A speaker sees one working control when iPhone chat switches between UIKit and the web view.
OUTCOME
  O1  A typed draft has one visible composer after the native field appears. Attachments and a native failure return the same draft to the web form.
  O2  A native thread button runs its existing action once and honours its disabled state.
  O3  Upload opens the presentation picker once. Cancelling leaves the chat ready to choose a file again.
  O4  The attachment menu stages a file only in its original chat. Sending uses the existing upload handler once.
  O5  Inline controls keep their original accessible button and action. The date picker sends the chosen local day.
  O6  A cancelled, late or incomplete native file selection never reaches another conversation.
  O7  Photo and unrestricted inputs keep the iPhone’s source choices.
PROVES   O1 -> shows one composer and returns the draft to the attachment menu and web fallback
         O2 -> routes a native thread button to its enabled web action
         O3 -> opens the presentation picker from its original tap and keeps it available after cancellation
         O4 -> stages a native attachment in its originating chat and sends it once
         O5 -> keeps the original accessibility and activation for inline controls; submits the chosen iPhone calendar day once
         O6 -> drops a cancelled or late selection and releases a partial file before retry
         O7 -> leaves Photos, Camera and unrestricted Files choices on a real iPhone tap
*/
import { readFileSync } from "node:fs";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ChatAction } from "@/lib/phone/chatSurface";
import PresentationInput from "../PresentationInput";
import ChatComposer from "./ChatComposer";
import { WorkspaceSidebar } from "./ChatWorkspace";
import IPhoneChatActionButton from "./IPhoneChatActionButton";
import IPhoneInlineButton from "./IPhoneInlineButton";
import { SpeakingDeadlineAction } from "../SpeakingDeadlineAction";

type PickResult = { cancelled: true } | { path: string; name: string; bytes: number; mimeType: string; lastModified: number };
const bridge = vi.hoisted(() => ({
  present: vi.fn<(options: { id: string; kind: string; model: { text?: string; fileOptions?: { id: string; title: string }[] } }) => Promise<void>>(),
  remove: vi.fn().mockResolvedValue(undefined),
  capabilities: vi.fn().mockResolvedValue({ buttons: true, inlineControls: true, documentPicker: true }),
  pickAttachment: vi.fn<(options: { accept: string }) => Promise<PickResult>>(),
  readAttachment: vi.fn<(range: { path: string; offset: number; length: number }) => Promise<{ data: string }>>(),
  releaseAttachment: vi.fn().mockResolvedValue(undefined),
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
  bridge.pickAttachment.mockReset().mockResolvedValue({ cancelled: true });
  bridge.readAttachment.mockReset();
  bridge.addListener.mockImplementation(async (_, handler) => { deliver = handler; return { remove() {} }; });
  host = document.createElement("div");
  document.body.appendChild(host);
  const sheet = document.createElement("style");
  sheet.textContent = styles;
  document.head.appendChild(sheet);
  root = createRoot(host);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 50, 180, 52));
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () =>
    host.querySelector("[data-chat-composer], [data-iphone-chat-action], [data-iphone-control]") });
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

it("opens the presentation picker from its original tap and keeps it available after cancellation", async () => {
  const receive = vi.fn();
  await draw(<PresentationInput compact nativeChat locale="pl" slides={[]} presentationRef={null} onChange={receive} />);
  await paint();
  expect(bridge.present.mock.calls.at(-1)![0]).toMatchObject({ kind: "inline", model: { title: "Prześlij prezentację" } });
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  const button = host.querySelector<HTMLButtonElement>("button[data-iphone-control]")!;
  const open = vi.spyOn(input, "click");
  await act(async () => button.click());
  expect(open).toHaveBeenCalledOnce();
  await act(async () => { input.dispatchEvent(new Event("cancel", { bubbles: true })); });
  expect(receive).not.toHaveBeenCalled();
  await act(async () => button.click());
  expect(open).toHaveBeenCalledTimes(2);
});

const picked: PickResult = { path: "selection", name: "talk.pdf", bytes: 6, mimeType: "application/pdf", lastModified: 10 };
function chatWithUpload(scope: string, receive: (file: File) => void, send = vi.fn()) {
  return <WorkspaceSidebar.Provider value={{ iphone: true, scope, needsSpace: false, show: () => {} }}>
    <ChatComposer key={scope} phoneChat onSend={send} files={[{ label: "Presentation", scope, accept: "application/pdf", sendFile: receive }]} />
  </WorkspaceSidebar.Provider>;
}
function pickFromDock() {
  const dock = bridge.present.mock.calls.at(-1)![0];
  deliver({ id: dock.id, action: "attachment", value: dock.model.fileOptions![0].id });
}

it("stages a native attachment in its originating chat and sends it once", async () => {
  const receive = vi.fn().mockResolvedValue(true);
  const send = vi.fn();
  await draw(chatWithUpload("first", receive, send));
  await paint();
  const first = bridge.present.mock.calls.at(-1)![0];
  await draw(chatWithUpload("second", receive, send));
  await paint();
  const current = bridge.present.mock.calls.at(-1)![0];
  await act(async () => {
    deliver({ id: first.id, action: "attachment", value: first.model.fileOptions![0].id });
    deliver({ id: current.id, action: "attachment", value: first.model.fileOptions![0].id });
  });
  expect(bridge.pickAttachment).not.toHaveBeenCalled();
  bridge.pickAttachment.mockResolvedValueOnce(picked);
  bridge.readAttachment.mockResolvedValueOnce({ data: btoa("slides") });
  await act(async () => pickFromDock());
  await paint();
  expect(bridge.pickAttachment.mock.calls).toEqual([[{ accept: "application/pdf" }]]);
  expect(bridge.releaseAttachment).toHaveBeenCalledWith({ path: "selection" });
  expect(host.textContent).toContain("talk.pdf");
  expect(receive).not.toHaveBeenCalled();
  await act(async () => host.querySelector<HTMLButtonElement>("[data-chat-send]")!.click());
  expect(receive).toHaveBeenCalledOnce();
  expect(receive.mock.calls[0][0]).toMatchObject({ name: "talk.pdf", size: 6, type: "application/pdf", lastModified: 10 });
  expect(send).not.toHaveBeenCalled();
});

it("drops a cancelled or late selection and releases a partial file before retry", async () => {
  const receive = vi.fn();
  await draw(chatWithUpload("first", receive));
  await paint();
  await act(async () => pickFromDock());
  expect(bridge.readAttachment).not.toHaveBeenCalled();
  let finish!: (file: PickResult) => void;
  bridge.pickAttachment.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await act(async () => pickFromDock());
  await draw(chatWithUpload("second", receive));
  await paint();
  bridge.readAttachment.mockResolvedValueOnce({ data: btoa("slides") });
  await act(async () => finish(picked));
  expect(bridge.releaseAttachment).toHaveBeenCalledOnce();
  expect(host.textContent).not.toContain("talk.pdf");
  bridge.pickAttachment.mockResolvedValueOnce(picked);
  bridge.readAttachment.mockResolvedValueOnce({ data: btoa("s") });
  await act(async () => pickFromDock());
  await paint();
  expect(bridge.releaseAttachment).toHaveBeenCalledTimes(2);
  expect(host.querySelector('[role="alert"]')?.textContent).toMatch(/choose it again/i);
  expect(receive).not.toHaveBeenCalled();
});

it("leaves Photos, Camera and unrestricted Files choices on a real iPhone tap", async () => {
  await draw(<WorkspaceSidebar.Provider value={{ iphone: true, scope: "photo", needsSpace: false, show: () => {} }}>
    <ChatComposer phoneChat onSend={vi.fn()} files={[
      { label: "Add a photo", accept: "image/*", scope: "photo", sendFile: vi.fn() },
      { label: "Send a file", scope: "photo", sendFile: vi.fn() },
    ]} />
  </WorkspaceSidebar.Provider>);
  await paint();
  const dock = bridge.present.mock.calls.at(-1)![0];
  expect(dock.model.fileOptions).toEqual([]);
  await act(async () => deliver({ id: dock.id, action: "files" }));
  await paint();
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  const picker = vi.spyOn(input, "click");
  const photo = Array.from(host.querySelectorAll<HTMLButtonElement>("button")).find(button => button.textContent === "Add a photo")!;
  await act(async () => photo.click());
  expect(input.accept).toBe("image/*");
  expect(picker).toHaveBeenCalledOnce();
  expect(bridge.pickAttachment).not.toHaveBeenCalled();
});

it("keeps the original accessibility and activation for inline controls", async () => {
  const play = vi.fn();
  await draw(<IPhoneInlineButton appearance="icon" symbol="play.fill" aria-label="Play original moment" onClick={play} />);
  await paint();
  const button = host.querySelector("button")!;
  expect(bridge.present.mock.calls.at(-1)![0]).toMatchObject({ kind: "inline", model: { symbol: "play.fill" } });
  expect(button.getAttribute("data-native-present")).toBe("inline");
  expect(button.getAttribute("aria-label")).toBe("Play original moment");
  expect(button.hasAttribute("aria-hidden")).toBe(false);
  await act(async () => button.click());
  expect(play).toHaveBeenCalledOnce();
  await draw(<IPhoneInlineButton appearance="icon" symbol="play.fill" aria-label="Play original moment" onClick={play} disabled />);
  await act(async () => button.click());
  expect(play).toHaveBeenCalledOnce();
});

it("submits the chosen iPhone calendar day once", async () => {
  const save = vi.fn();
  await draw(<SpeakingDeadlineAction onSave={save} setup={{ open_deadline: true }} />);
  const day = host.querySelector<HTMLInputElement>('input[type="date"]')!;
  const submit = host.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  expect(submit.disabled).toBe(true);
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    set.call(day, "2099-03-28");
    day.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await act(async () => submit.click());
  expect(save.mock.calls).toEqual([["2099-03-28"]]);
});
