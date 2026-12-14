// @vitest-environment jsdom
/*
STORY    As a speaker, I want my own chats in one sidebar, without a dedicated coach entry (backend N732).
OUTCOME
  O1  Personal conversations have one flat list.
  O2  Opening a plain chat opens the coach's pane on that chat; opening a
      project's chat opens its project.
  O3  "New chat" makes a chat and opens it.
  O4  In an open chat, the thread shows that chat's messages, and a message
      typed there names it.
  O5  A tap on the open chat's name (its header) renames it in its row.
  O6  Archive hides the project or coach from the active list and restore
      brings the same row back.
PROVES   O1, O2 -> "opens an ordinary conversation and a project from the same list"
         O3 -> "makes a new chat and opens it"
         O4 -> "an open chat shows its own messages and names what is typed in it"
         O5 -> "a tap on the open chat's name renames it"
         O6 -> "removes the archived project chat immediately, even while its chat identity is still returned"
               "hides an archived project on load and follows restore and archive from the project list"
               "keeps an archived coach out of the active list and shows it again after restore"
*/
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { OWN_CHAT_TITLED_EVENT } from "@/lib/funnel/loungeLocalThread";
import { publishProjectTrainings, removeProjectTraining } from "@/lib/willab/projectTrainings";
import type { TrainingArc } from "@/services/api/trainings";

const api = vi.hoisted(() => ({ list: vi.fn(), create: vi.fn(), rename: vi.fn(), trainings: vi.fn(), archive: vi.fn(), archiveChat: vi.fn() }));
vi.mock("@/services/api/ownChats", async (original) => ({
  ...await original<typeof import("@/services/api/ownChats")>(),
  listOwnChats: api.list, createOwnChat: api.create, renameOwnChat: api.rename, giveOwnChatProject: vi.fn(), archiveOwnChat: api.archiveChat,
}));
vi.mock("@/services/api/bootPrefetch", () => ({ takeTrainings: api.trainings }));
vi.mock("@/services/api/projectArchive", () => ({ archiveProject: api.archive }));
vi.mock("../pdfSlides", () => ({ PdfPage: () => null }));

import ProductHome from "./ProductHome";
import { WorkspaceSidebar } from "./ChatWorkspace";
import { askRenameOpenOwnChat, openOwnChatNow, setOpenOwnChat, shownIn, typedHint } from "./loungePlace";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const pitch = { arcId: "arc-1", topic: "Pitch", takes: [], archived: false, deletion: null } as unknown as TrainingArc;
const chats = [
  { id: "c-coach", title: "Speaking coach", arcId: null, section: "speaking", lastUsedAt: null },
  { id: "c-pitch", title: "Pitch", arcId: "arc-1", section: null, lastUsedAt: null },
  { id: "c-ideas", title: "Ideas", arcId: null, section: null, lastUsedAt: null },
];

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
  api.list.mockReset().mockResolvedValue(chats);
  api.trainings.mockReset().mockResolvedValue([pitch]);
  api.create.mockReset();
  api.archive.mockReset();
  api.archiveChat.mockReset();
  setOpenOwnChat(null);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const draw = async (props: Partial<Parameters<typeof ProductHome>[0]> = {}) => {
  await act(async () => {
    root.render(<ProductHome onOpenSpeaking={vi.fn()} onOpenProject={vi.fn()} {...props} />);
  });
};
const row = (name: string) => [...host.querySelectorAll<HTMLElement>("[data-own-chats] button")]
  .find((button) => button.textContent?.trim().endsWith(name))!;

it("opens an ordinary conversation and a project from the same list", async () => {
  const onOpenSpeaking = vi.fn();
  const onOpenProject = vi.fn();
  await draw({ onOpenSpeaking, onOpenProject });
  expect(host.querySelector("[data-product-projects]")).toBeNull();
  expect(host.querySelector('[data-chat-row="c-coach"]')?.textContent).toContain("New chat");
  for (const name of ["Pitch", "Ideas"]) expect(row(name), name).toBeTruthy();
  await act(async () => row("Ideas").click());
  expect(openOwnChatNow()).toBe("c-ideas");
  expect(onOpenSpeaking).toHaveBeenCalled();
  await act(async () => row("Pitch").click());
  expect(openOwnChatNow()).toBe("c-pitch");
  expect(onOpenProject).toHaveBeenCalledWith(pitch);
});

it("makes a new chat and opens it", async () => {
  api.create.mockResolvedValue({ id: "c-new", title: "New chat", arcId: null, section: null, lastUsedAt: null });
  const onOpenSpeaking = vi.fn();
  await draw({ onOpenSpeaking });
  await act(async () => (host.querySelector("[data-new-chat]") as HTMLButtonElement).click());
  expect(api.create).toHaveBeenCalled();
  expect(openOwnChatNow()).toBe("c-new");
  expect(onOpenSpeaking).toHaveBeenCalled();
  api.list.mockResolvedValue([{ id: "c-new", title: "Weekend library opening hours" }, ...chats]);
  await act(async () => window.dispatchEvent(new Event(OWN_CHAT_TITLED_EVENT)));
  expect(row("Weekend library opening hours")).toBeTruthy();
  expect(openOwnChatNow()).toBe("c-new");
});

it("removes the archived project chat immediately, even while its chat identity is still returned", async () => {
  api.archive.mockResolvedValue(true);
  const onRemoveProject = vi.fn();
  await draw({ onRemoveProject });
  expect(row("Pitch")).toBeTruthy();
  await act(async () => row("Pitch").click());
  await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="More options for Pitch"]')!.click());
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>('[role="menu"] button')]
    .find((button) => button.textContent?.trim() === "Archive")!.click());

  expect(api.archive).toHaveBeenCalledWith("arc-1");
  expect(api.archiveChat).not.toHaveBeenCalled();
  expect(onRemoveProject).toHaveBeenCalledWith("arc-1");
  expect(row("Pitch")).toBeUndefined();
  expect(row("Ideas")).toBeTruthy();
});

it("hides an archived project on load and follows restore and archive from the project list", async () => {
  api.trainings.mockResolvedValue([]);
  await draw({ pendingProjects: [{ key: "retry", ownerId: "speaker", projectId: "arc-1",
    topic: "Pitch", takeIndex: 2, startedAt: 0 }] });
  expect(host.querySelector('[data-home-row="c-pitch"]')).toBeNull();
  expect(host.querySelector('[data-home-row="pending:retry"]')).toBeNull();

  await act(async () => publishProjectTrainings([pitch]));
  expect(row("Pitch")).toBeTruthy();
  await act(async () => removeProjectTraining("arc-1"));
  expect(row("Pitch")).toBeUndefined();
});

it("keeps an archived coach out of the active list and shows it again after restore", async () => {
  const change = vi.fn();
  await draw({ structure: { layout: { coach: "archived", builder: "active" }, change } });
  expect(row("Speaking coach")).toBeUndefined();
  expect(row("Pitch")).toBeTruthy();
  expect(host.querySelector('[data-home-row="archived-speaking"]')).toBeNull();
  await draw({ structure: { layout: { coach: "active", builder: "active" }, change } });
  expect(host.querySelector('[data-chat-row="c-coach"]')?.textContent).toContain("New chat");
});

it("an open chat shows its own messages and names what is typed in it", () => {
  setOpenOwnChat("c-ideas");
  const mine = { metadata: {}, own_chat_id: "c-ideas" };
  const other = { metadata: {}, own_chat_id: "c-coach" };
  const typedHere = { metadata: { chat_id: "c-ideas" } };
  expect(shownIn(mine, "speaking")).toBe(true);
  expect(shownIn(other, "speaking")).toBe(false);
  expect(shownIn(typedHere, "speaking")).toBe(true);
  expect(typedHint("speaking", null)).toMatchObject({ chat_id: "c-ideas" });
  expect(typedHint(null, null)).toEqual({ chat_id: "c-ideas" });
});

it("a tap on the open chat's name renames it", async () => {
  await draw();
  await act(async () => row("Ideas").click());
  await act(async () => askRenameOpenOwnChat());
  const field = host.querySelector<HTMLInputElement>("[data-own-chats] input");
  expect(field?.value).toBe("Ideas");
});

it("keeps New chat below the iPhone list without an archive shortcut", async () => {
  await act(async () => root.render(<WorkspaceSidebar.Provider value={{ iphone: true, needsSpace: false, show: vi.fn() }}>
    <ProductHome onOpenSpeaking={vi.fn()} onOpenProject={vi.fn()} />
  </WorkspaceSidebar.Provider>));
  expect(row("Ideas")).toBeTruthy();
  expect(host.querySelector(".iphone-new-chat")?.textContent).toContain("New chat");
  expect(host.textContent).not.toContain("Archived chats");
  expect(api.archive).not.toHaveBeenCalled();
  expect(api.archiveChat).not.toHaveBeenCalled();
});
