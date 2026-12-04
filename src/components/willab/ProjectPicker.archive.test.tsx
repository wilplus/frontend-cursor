// @vitest-environment jsdom
/*
STORY    As a speaker, I can archive a project from its chat row.
OUTCOME
  O1  The chat menu offers Archive and keeps deletion in Chat data.
  O2  Archiving removes just that project from the active list.
  O3  A failed archive keeps the row and shows the error.
  O4  A project with a deletion request is locked and has no menu.
PROVES   O1, O2 -> "archives just the selected project from the chat menu"
         O3 -> "keeps the chat and shows an error when archiving fails"
         O4 -> "locks a project with an open deletion request"
WHY      SET-06 follows archiving from the retired project picker to the unified chat list.
*/
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { TrainingArc } from "@/services/api/trainings";
import ProductHome from "./chats/ProductHome";

const api = vi.hoisted(() => ({ archiveProject: vi.fn(), archiveOwnChat: vi.fn() }));
vi.mock("@/services/api/projectArchive", () => ({ archiveProject: api.archiveProject }));
vi.mock("@/services/api/ownChats", () => ({
  listOwnChats: async () => [],
  archiveOwnChat: api.archiveOwnChat,
  createOwnChat: vi.fn(),
  renameOwnChat: vi.fn(),
}));
vi.mock("./pdfSlides", () => ({ PdfPage: () => null }));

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
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  api.archiveProject.mockReset();
  api.archiveOwnChat.mockReset();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const row = (id: string) => container.querySelector(`[data-home-row="${id}"]`);
const item = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('[role="menu"] button')]
  .find((button) => button.textContent?.trim() === label);
const menu = () => container.querySelector<HTMLButtonElement>('button[aria-label="More options for Board pitch"]');

async function renderWith(knownProjects: TrainingArc[]) {
  await act(async () => root.render(<ProductHome knownProjects={knownProjects}
    onOpenSpeaking={vi.fn()} onOpenProject={vi.fn()} />));
}

it("archives just the selected project from the chat menu", async () => {
  api.archiveProject.mockResolvedValue(true);
  await renderWith([project(), project({ arcId: "arc-2", topic: "Team update" })]);
  await act(async () => menu()?.click());
  expect(item("Delete")).toBeUndefined();
  expect(item("Chat data")).toBeDefined();
  await act(async () => item("Archive")!.click());
  expect(api.archiveProject).toHaveBeenCalledExactlyOnceWith("arc-1");
  expect(api.archiveOwnChat).not.toHaveBeenCalled();
  expect(row("arc-1")).toBeNull();
  expect(row("arc-2")?.textContent).toContain("Team update");
});

it("keeps the chat and shows an error when archiving fails", async () => {
  api.archiveProject.mockResolvedValue(false);
  await renderWith([project()]);
  await act(async () => menu()?.click());
  await act(async () => item("Archive")!.click());
  expect(row("arc-1")?.textContent).toContain("Board pitch");
  expect(row("arc-1")?.textContent).toContain("Couldn't archive. Try again.");
});

it("locks a project with an open deletion request", async () => {
  await renderWith([project({ deletion: { state: "pending", dueAt: null, cancellable: true } })]);
  expect(row("arc-1")?.textContent).toContain("Deletion pending");
  expect(row("arc-1")?.querySelector("button")?.disabled).toBe(true);
  expect(menu()).toBeNull();
});
