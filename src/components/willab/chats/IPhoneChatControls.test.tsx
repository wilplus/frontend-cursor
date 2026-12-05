// @vitest-environment jsdom
/*
STORY    A speaker sees one working control when iPhone chat switches between UIKit and the web view.
OUTCOME
  O1  A typed draft has one visible composer after the native field appears. Attachments and a native failure return the same draft to the web form.
  O2  A native thread button runs its existing action once and honours its disabled state.
  O3  Upload opens the presentation picker once. Cancelling leaves the chat ready to choose a file again.
PROVES   O1 -> shows one composer and returns the draft to the attachment menu and web fallback
         O2 -> routes a native thread button to its enabled web action
         O3 -> opens the presentation picker from the native action and keeps it available after cancellation
*/
import { readFileSync } from "node:fs";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ChatAction } from "@/lib/phone/chatSurface";
import PresentationInput from "../PresentationInput";
import ChatComposer from "./ChatComposer";
import { useIPhoneChatRows } from "./IPhoneChatRows";
import ProjectRowMenu from "../ProjectRowMenu";
import { WorkspaceSidebar } from "./ChatWorkspace";
import IPhoneChatActionButton from "./IPhoneChatActionButton";

const bridge = vi.hoisted(() => ({
  present: vi.fn<(options: { id: string; kind: string; model: { text?: string; stagedFile?: boolean; fileOptions?: { id: string; title: string }[] } }) => Promise<void | { labelWidth: number; labelHeight: number }>>(),
  remove: vi.fn().mockResolvedValue(undefined),
  capabilities: vi.fn().mockResolvedValue({ buttons: true, documentPicker: true, stagedAttachments: true, anchoredMenus: true }),
  pickAttachment: vi.fn(), readAttachment: vi.fn(), releaseAttachment: vi.fn().mockResolvedValue(undefined),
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
  bridge.present.mockImplementationOnce(() => new Promise(resolve => { acknowledge = () => resolve(); }));
  bridge.present.mockImplementationOnce(() => new Promise(resolve => { acknowledgeEdit = () => resolve(); }));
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
  expect(getComputedStyle(field).visibility).toBe("hidden");
  expect(field.value).toBe("Edited draft");
  expect(form.getAttribute("aria-hidden")).toBe("true");
  const choice = document.querySelector<HTMLButtonElement>("[data-chat-files-menu] button")!;
  expect(choice.closest('[aria-hidden="true"]')).toBeNull();
  await act(async () => choice.click());
  expect(pick).toHaveBeenCalledOnce();
  bridge.present.mockRejectedValue(new Error("Native view unavailable"));
  await act(async () => deliver({ id, action: "change", value: "Edited twice", revision: 2 }));
  await paint();
  expect(getComputedStyle(field).visibility).toBe("visible");
  await act(async () => form.querySelector<HTMLButtonElement>("[data-chat-send]")!.click());
  expect(send.mock.calls).toEqual([["Edited twice"]]);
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

it("opens the presentation picker from the native action and keeps it available after cancellation", async () => {
  const receive = vi.fn();
  await draw(<PresentationInput compact nativeChat locale="pl" slides={[]} presentationRef={null} onChange={receive} />);
  await paint();
  const native = bridge.present.mock.calls[0][0];
  expect(native.model).toMatchObject({ style: "upload", title: "Prześlij prezentację", disabled: false });
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  const open = vi.spyOn(input, "click");
  await act(async () => { deliver({ id: native.id, action: "press" }); });
  expect(open).toHaveBeenCalledOnce();
  await act(async () => { input.dispatchEvent(new Event("cancel", { bubbles: true })); });
  expect(receive).not.toHaveBeenCalled();
  await act(async () => { deliver({ id: native.id, action: "press" }); });
  expect(open).toHaveBeenCalledTimes(2);
});

it("uses the measured full native title for the history link", async () => {
  bridge.present.mockResolvedValue({ labelWidth: 225, labelHeight: 52 });
  await draw(<IPhoneChatActionButton actionStyle="history">Wczytaj wcześniejsze wiadomości</IPhoneChatActionButton>);
  await paint();
  const slot = host.querySelector<HTMLElement>("[data-iphone-chat-action]")!;
  expect(slot.style.getPropertyValue("--iphone-label-width")).toBe("225px");
  expect(slot.style.getPropertyValue("--iphone-label-height")).toBe("52px");
});

it("keeps the native editor for a cancelled picker and sends a selected document just once", async () => {
  const sendFile = vi.fn().mockResolvedValue(true);
  const onSend = vi.fn();
  const file = { path: "selection", bytes: 3, mimeType: "application/pdf", name: "slides.pdf", lastModified: 1 };
  bridge.pickAttachment.mockResolvedValueOnce({ cancelled: true }).mockResolvedValueOnce(file);
  bridge.readAttachment.mockResolvedValue({ data: "UERG" });
  await draw(<WorkspaceSidebar.Provider value={{ iphone: true, scope: "own", needsSpace: false, show: () => {} }}>
    <ChatComposer phoneChat initialValue="My draft" onSend={onSend} files={[{ label: "Upload presentation", accept: ".pdf,application/pdf", sendFile }]} />
  </WorkspaceSidebar.Provider>);
  await paint();
  const editor = bridge.present.mock.calls.at(-1)![0];
  const option = editor.model.fileOptions![0];
  const select = () => deliver({ id: editor.id, action: "attachment", value: option.id });
  await act(async () => select());
  await paint();
  expect(host.querySelector("form")?.dataset.nativePresent).toBe("editor");
  expect(host.textContent).not.toContain("slides.pdf");
  await act(async () => select());
  await paint();
  expect(bridge.present.mock.calls.at(-1)![0].model.stagedFile).toBe(true);
  expect(host.textContent).toContain("slides.pdf");
  expect(bridge.remove).not.toHaveBeenCalled();
  expect(sendFile).not.toHaveBeenCalled();
  await act(async () => {
    deliver({ id: editor.id, action: "send", value: "My draft" });
    deliver({ id: editor.id, action: "send", value: "My draft" });
  });
  expect(sendFile).toHaveBeenCalledOnce();
  expect(sendFile.mock.calls[0][0].name).toBe("slides.pdf");
  expect(onSend).not.toHaveBeenCalled();
  expect(host.querySelector("textarea")!.value).toBe("My draft");
  expect(bridge.releaseAttachment).toHaveBeenCalledOnce();
});

it("opens the selected row action without replacing the native list or opening the chat", async () => {
  const edit = vi.fn().mockResolvedValue(true);
  const open = vi.fn();
  function Row() {
    const list = useIPhoneChatRows(true);
    return <nav ref={list}><div data-home-row="one"><button data-chat-row="one" title="My chat" onClick={open} />
      <ProjectRowMenu label="My chat" actions={[{ label: "Edit", onRun: edit }]} /></div></nav>;
  }
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => host.querySelector("nav") });
  await draw(<Row />);
  await paint();
  const native = bridge.present.mock.calls.find(([slot]) => slot.kind === "rows")![0];
  expect(native.model).toMatchObject({ rows: [{ id: "one", menu: [{ id: "Edit", title: "Edit" }] }] });
  await act(async () => deliver({ id: native.id, action: "rowAction", row: "one", value: "Edit" }));
  expect(edit).toHaveBeenCalledOnce();
  expect(open).not.toHaveBeenCalled();
  expect(document.querySelector('[role="menu"]')).toBeNull();
  expect(host.querySelector("nav")?.dataset.nativePresent).toBe("rows");
});
