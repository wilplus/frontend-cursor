// @vitest-environment jsdom
/*
STORY    As a speaker, I want to see my projects in Data & consent, unarchive
         archived ones, and request project deletion only after a signed
         confirm and cancel it while pending, so that I manage my projects
         safely (deletion).
OUTCOME
  O1  When deletion is switched off (PROJECT_DELETE_ENABLED), the list
      opens as "Archived chats" and no project can be deleted or cancelled.
  O2  Archived projects are listed and marked; Unarchive sends one request
      and unmarks the row; a failed unarchive says so and changes nothing.
  O3  Switched on, Delete asks first with the signed words and sends nothing
      until "Request deletion"; then the row says "Deletion pending".
  O4  Switched on, a pending row the backend says is cancellable offers
      "Cancel deletion", which puts the row back.
  O5  The old Principles section stays available for deletion without a broken restore action.
PROVES   O1 -> "switched off, no project can be deleted"
         O2 -> "archived projects are marked and can be unarchived; a failure changes nothing"
               "loads archived chats only when opened from Settings"
         O3 -> "asks first with the signed words, and sends nothing until confirmed"
         O4 -> "offers Cancel deletion, which puts the row back"
         O5 -> "keeps retired chat data manageable exactly once, with confirmation and cancellation"
WHY      Founder 2026-09-26 (N14), moved from chat menus on 2026-12-01 (N735).
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const flag = vi.hoisted(() => ({ on: true }));
const api = vi.hoisted(() => ({
  bffFetch: vi.fn(),
  fetchTrainings: vi.fn(),
  unarchiveProject: vi.fn(),
  requestProjectDeletion: vi.fn(),
  cancelProjectDeletion: vi.fn(),
  fetchTrainingConsent: vi.fn(),
  listOwnChats: vi.fn(),
  archiveOwnChat: vi.fn(),
  fetchChatStructure: vi.fn(),
  setOwnChatDeletionRequested: vi.fn(),
}));

vi.mock("@/lib/api/bffFetch", () => ({ bffFetch: api.bffFetch }));
vi.mock("@/services/api/ownChats", async (original) => ({
  ...await original<typeof import("@/services/api/ownChats")>(),
  listOwnChats: api.listOwnChats, archiveOwnChat: api.archiveOwnChat,
  setOwnChatDeletionRequested: api.setOwnChatDeletionRequested,
}));
vi.mock("@/services/api/chatStructure", () => ({ fetchChatStructure: api.fetchChatStructure, changeChatStructure: vi.fn() }));

vi.mock("@/lib/willab/projectDeletionCopy", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/willab/projectDeletionCopy")>();
  return {
    ...actual,
    get PROJECT_DELETE_ENABLED() {
      return flag.on;
    },
  };
});
vi.mock("@/services/api/trainings", () => ({ fetchTrainings: api.fetchTrainings }));
vi.mock("@/services/api/trainingConsent", () => ({
  fetchTrainingConsent: api.fetchTrainingConsent,
}));
vi.mock("@/services/api/projectArchive", () => ({
  unarchiveProject: api.unarchiveProject,
}));
vi.mock("@/services/api/projectDeletion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/api/projectDeletion")>();
  return {
    ...actual,
    requestProjectDeletion: api.requestProjectDeletion,
    cancelProjectDeletion: api.cancelProjectDeletion,
  };
});

import ProjectsCard, { ArchivedChatsCard, type ChatDataSelection } from "./ProjectsCard";
import { PROJECT_ARCHIVE_COPY as ARCHIVE } from "@/lib/willab/projectArchiveCopy";
import { PROJECT_DELETION_COPY as COPY } from "@/lib/willab/projectDeletionCopy";
import type { TrainingArc } from "@/services/api/trainings";

function project(over: Partial<TrainingArc> = {}): TrainingArc {
  return {
    arcId: "arc-1",
    topic: "Board pitch",
    createdAt: null,
    takeCount: 2,
    takes: [],
    batchVerified: false,
    idealReady: false,
    bestPresentationArcId: "arc-1",
    coverRef: null,
    deletion: null,
    archived: false,
    ...over,
  };
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  flag.on = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  for (const fn of Object.values(api)) fn.mockReset();
  api.fetchTrainingConsent.mockResolvedValue(null);
  api.listOwnChats.mockResolvedValue([]);
  api.fetchChatStructure.mockResolvedValue(null);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const flush = () => act(async () => {
  for (let i = 0; i < 4; i += 1) await Promise.resolve();
});
const button = (label: string, scope: ParentNode = document.body) =>
  Array.from(scope.querySelectorAll<HTMLButtonElement>("button"))
    .find((b) => b.textContent?.trim() === label);

async function openWith(projects: TrainingArc[], selection: ChatDataSelection = "archived") {
  api.fetchTrainings.mockResolvedValue(projects);
  await act(async () => root.render(createElement(ProjectsCard, { selection })));
  await flush();
  expect(api.fetchTrainings).toHaveBeenCalledWith({ includeArchived: true });
}

it("loads archived chats only when opened from Settings", async () => {
  api.fetchTrainings.mockResolvedValue([project({ archived: true })]);
  await act(async () => root.render(createElement(ArchivedChatsCard)));
  expect(api.fetchTrainings).not.toHaveBeenCalled();
  expect(api.listOwnChats).not.toHaveBeenCalled();
  await act(async () => button("Archived chats")!.click());
  await flush();
  expect(api.fetchTrainings).toHaveBeenCalledWith({ includeArchived: true });
  expect(button(ARCHIVE.unarchive)).toBeDefined();
});

it("keeps a text-only archive here and restores a project archived with the old chat control", async () => {
  const plain = { id: "chat-only", title: "Speech notes", arcId: null, archived: true };
  const linked = { id: "chat-project", title: "Board pitch", arcId: "arc-1", archived: true };
  api.listOwnChats.mockResolvedValue([plain, linked]);
  api.archiveOwnChat.mockImplementation(async (id: string) => ({ ...(id === plain.id ? plain : linked), archived: false }));
  await openWith([project()]);
  const rows = [...container.querySelectorAll("li")];
  const textRow = rows.find((row) => row.textContent?.includes("Speech notes"))!;
  const projectRow = rows.find((row) => row.textContent?.includes("Board pitch"))!;
  expect(projectRow.textContent).toContain("Archived");
  expect(button("Delete", projectRow)).toBeDefined();
  expect(button("Delete", textRow)).toBeUndefined();
  await act(async () => button(ARCHIVE.unarchive, projectRow)?.click());
  await act(async () => button(ARCHIVE.unarchive, textRow)?.click());
  expect(api.archiveOwnChat.mock.calls).toEqual([[linked.id, false], [plain.id, false]]);
  expect(api.unarchiveProject).not.toHaveBeenCalled();
  expect(container.textContent).not.toContain("Speech notes");
});

it("requests deletion for a text-only archive and can cancel the saved request after reload", async () => {
  const chat = { id: "chat-only", title: "Speech notes", arcId: null, archived: true, deletionRequested: false };
  api.listOwnChats.mockResolvedValue([chat]);
  api.setOwnChatDeletionRequested.mockImplementation(async (_id: string, requested: boolean) => ({
    ...chat, deletionRequested: requested,
  }));
  await openWith([]);
  await act(async () => button(COPY.confirm)?.click());
  const dialog = document.querySelector('[role="dialog"]')!;
  expect(dialog.textContent).toContain('Delete "Speech notes"?');
  expect(api.setOwnChatDeletionRequested).not.toHaveBeenCalled();
  await act(async () => button(COPY.confirm, dialog)?.click());
  expect(api.setOwnChatDeletionRequested).toHaveBeenLastCalledWith(chat.id, true);
  expect(api.requestProjectDeletion).not.toHaveBeenCalled();
  expect(container.textContent).toContain("Deletion requested");
  expect(button(ARCHIVE.unarchive)).toBeUndefined();

  api.listOwnChats.mockResolvedValue([{ ...chat, deletionRequested: true }]);
  await act(async () => root.render(createElement(ProjectsCard, { key: "reload", selection: "archived" })));
  expect(container.textContent).toContain("Deletion requested");
  await act(async () => button(COPY.cancel)?.click());
  expect(api.setOwnChatDeletionRequested).toHaveBeenLastCalledWith(chat.id, false);
  expect(button(ARCHIVE.unarchive)).toBeDefined();
});

it("keeps retired chat data manageable exactly once, with confirmation and cancellation", async () => {
  const { listOwnChats } = await vi.importActual<typeof import("@/services/api/ownChats")>("@/services/api/ownChats");
  const raw = { id: "history", title: "", section: "principles", archived: false, deletion_requested: false };
  api.bffFetch.mockResolvedValue({ kind: "response", ok: true, body: { chats: [], retired: [raw] } });
  api.listOwnChats.mockImplementation(listOwnChats);
  expect(await listOwnChats()).toEqual([]);
  const archived = { id: raw.id, title: "", section: raw.section, archived: true, deletionRequested: false };
  api.archiveOwnChat.mockResolvedValue(archived);
  api.setOwnChatDeletionRequested.mockImplementation(async (_id: string, requested: boolean) => ({
    ...archived, deletionRequested: requested,
  }));

  await openWith([]);
  expect(container.textContent).toContain("Principles");
  expect(button(ARCHIVE.unarchive)).toBeUndefined();
  await act(async () => button(COPY.confirm)!.click());
  const dialog = document.querySelector('[role="dialog"]')!;
  expect(dialog.textContent).toContain('Delete "Principles"?');
  expect(api.archiveOwnChat).not.toHaveBeenCalled();
  expect(api.setOwnChatDeletionRequested).not.toHaveBeenCalled();
  await act(async () => button(COPY.confirm, dialog)!.click());
  expect(api.archiveOwnChat).toHaveBeenCalledExactlyOnceWith(raw.id, true);
  expect(api.setOwnChatDeletionRequested).toHaveBeenCalledExactlyOnceWith(raw.id, true);

  const pending = { ...raw, archived: true, deletion_requested: true };
  api.bffFetch.mockResolvedValue({ kind: "response", ok: true, body: { chats: [pending], retired: [pending] } });
  await act(async () => root.render(<ProjectsCard key="reload" selection="archived" />));
  expect(container.querySelectorAll("li")).toHaveLength(1);
  expect(container.textContent).toContain("Deletion requested");
  await act(async () => button(COPY.cancel)!.click());
  expect(api.setOwnChatDeletionRequested).toHaveBeenLastCalledWith(raw.id, false);
  expect(button(ARCHIVE.unarchive)).toBeUndefined();
  expect(button(COPY.confirm)).toBeDefined();
});

it("accepts a request for a carried-over coach chat archived before the unified list", async () => {
  const chat = { id: "old-coach", title: "New chat", arcId: null, archived: false,
    section: "speaking", deletionRequested: false };
  api.listOwnChats.mockResolvedValue([chat]);
  api.fetchChatStructure.mockResolvedValue({ coach: "archived", builder: "active" });
  api.archiveOwnChat.mockResolvedValue({ ...chat, archived: true });
  api.setOwnChatDeletionRequested.mockResolvedValue({ ...chat, archived: true, deletionRequested: true });
  await openWith([]);
  expect(container.querySelectorAll("li")).toHaveLength(1);
  await act(async () => button(COPY.confirm)?.click());
  expect(api.archiveOwnChat).not.toHaveBeenCalled();
  const dialog = document.querySelector('[role="dialog"]')!;
  await act(async () => button(COPY.confirm, dialog)?.click());
  expect(api.archiveOwnChat).toHaveBeenCalledWith(chat.id, true);
  expect(api.setOwnChatDeletionRequested).toHaveBeenCalledWith(chat.id, true);
  expect(container.textContent).toContain("Deletion requested");
});

describe("deletion disabled", () => {
  it("switched off, no project can be deleted", async () => {
    flag.on = false;
    await openWith([
      project(),
      project({ arcId: "arc-2", topic: "Town hall", deletion: { state: "pending", dueAt: null, cancellable: true } }),
    ]);
    expect(container.textContent).not.toContain("Board pitch");
    expect(container.textContent).toContain("Town hall");
    expect(button("Delete")).toBeUndefined();
    expect(button(COPY.cancel)).toBeUndefined();
    expect(api.fetchTrainingConsent).not.toHaveBeenCalled();
  });
});

describe("archived projects", () => {
  it("archived projects are marked and can be unarchived; a failure changes nothing", async () => {
    await openWith([project({ archived: true })]);
    const row = () => container.querySelector("li") as HTMLElement;
    expect(row().textContent).toContain(ARCHIVE.archived);

    api.unarchiveProject.mockResolvedValue(false);
    await act(async () => button(ARCHIVE.unarchive)?.click());
    await flush();
    expect(row().querySelector('[role="alert"]')?.textContent).toBe("Couldn't save that. Try again.");
    expect(row().textContent).toContain(ARCHIVE.archived);

    api.unarchiveProject.mockResolvedValue(true);
    await act(async () => button(ARCHIVE.unarchive)?.click());
    await flush();
    expect(api.unarchiveProject).toHaveBeenLastCalledWith("arc-1");
    expect(api.unarchiveProject).toHaveBeenCalledTimes(2);
    expect(row()).toBeNull();
    expect(button(ARCHIVE.unarchive)).toBeUndefined();
  });
});

describe("Delete, once switched on", () => {
  it("asks first with the signed words, and sends nothing until confirmed", async () => {
    await openWith([project()], { chatId: "chat-project", arcId: "arc-1" });
    await act(async () => button("Delete")?.click());
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.textContent).toContain('Delete "Board pitch"?');
    expect(dialog.textContent).toContain(
      "Every take in this project and its ideal text will be permanently deleted. The deletion happens 7 days from now and can't be undone after that. Until then the project is locked, and you can cancel.",
    );
    expect(api.requestProjectDeletion).not.toHaveBeenCalled();

    api.requestProjectDeletion.mockResolvedValue({
      ok: true, deletion: { state: "pending", dueAt: "2026-10-03" },
    });
    await act(async () => button(COPY.confirm, dialog)?.click());
    await flush();
    expect(api.requestProjectDeletion).toHaveBeenCalledWith("arc-1");
    expect(container.textContent).toContain("Deletion pending");
    expect(button("Delete")).toBeUndefined();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});

describe("a pending deletion, once switched on", () => {
  it("offers Cancel deletion, which puts the row back", async () => {
    await openWith([
      project({ deletion: { state: "pending", dueAt: null, cancellable: true } }),
    ], { chatId: "chat-project", arcId: "arc-1" });
    expect(container.textContent).toContain("Deletion pending");
    api.cancelProjectDeletion.mockResolvedValue({ ok: true, deletion: null });
    await act(async () => button(COPY.cancel)?.click());
    await flush();
    expect(api.cancelProjectDeletion).toHaveBeenCalledWith("arc-1");
    expect(container.textContent).not.toContain("Deletion pending");
    expect(button("Delete")).toBeDefined();
  });
});
