// @vitest-environment jsdom
/*
STORY    As a speaker, I want Speaking Coach and my chats in one sidebar that
         is available throughout the chat workspace.
OUTCOME  Selecting a chat or project keeps the sidebar and shows the selected avatar in the header.
PROVES   Personal and project chats open with the same initial and color as their row (N805).
*/
import { act, createElement, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrainingArc } from "@/services/api/trainings";

const session = vi.hoisted(() => ({ signedIn: true as boolean | null }));
const state = vi.hoisted(() => ({
  fetchTrainings: vi.fn(),
  legacyRead: vi.fn(),
}));
vi.mock("../useSignedIn", () => ({ useSignedIn: () => session.signedIn }));
vi.mock("../useUserId", () => ({ useUserId: () => session.signedIn ? "signed-in-owner" : null }));
vi.mock("@/services/api/ownChats", async (original) => ({
  ...await original<typeof import("@/services/api/ownChats")>(),
  listOwnChats: async () => [
    { id: "chat-1", title: "New chat", arcId: null, section: null, lastUsedAt: null },
    { id: "chat-2", title: "Ideas", arcId: null, section: null, lastUsedAt: null },
    { id: "chat-3", title: "Rehearsal", arcId: "c", section: null, lastUsedAt: null },
  ],
  createOwnChat: vi.fn(), renameOwnChat: vi.fn(), archiveOwnChat: vi.fn(),
}));
vi.mock("@/services/api/chatStructure", () => ({
  fetchChatStructure: async () => ({ coach: "active", builder: "active" }),
  changeChatStructure: vi.fn(),
}));
vi.mock("./useChats", () => ({
  useChatsDecided: () => session.signedIn,
  useChatList: (on: boolean) => {
    useEffect(() => { if (on) state.legacyRead(); }, [on]);
    return { chats: [], reload: vi.fn() };
  },
  useForgetChatsSignedOut: vi.fn(),
}));
vi.mock("@/services/api/trainings", () => ({ fetchTrainings: state.fetchTrainings }));
vi.mock("@/components/dashboard/DashboardHeader", () => ({ DashboardAccountMenu: () => null }));
vi.mock("../useBackDismiss", () => ({ useBackStop: vi.fn(), useBackDismiss: vi.fn() }));

import ChatWorkspace from "./ChatWorkspace";
import { ProjectChatHeader } from "../ProjectChat";
import { useChatsDoor } from "./useChatsDoor";

const arc = (arcId: string, topic: string, archived = false): TrainingArc => ({
  arcId,
  topic,
  createdAt: null,
  takeCount: 0,
  takes: [],
  batchVerified: false,
  idealReady: false,
  bestPresentationArcId: arcId,
  coverRef: null,
  deletion: null,
  archived,
});

let root: Root;
let host: HTMLDivElement;

function Surface({ onOpenProject }: { onOpenProject: (project: TrainingArc) => void }) {
  const [project, setProject] = useState<TrainingArc | null>(null);
  const door = useChatsDoor(undefined, {
    activeProject: project,
    onOpenProject: (arc) => { setProject(arc); onOpenProject(arc); },
    onLeaveProject: () => setProject(null),
  });
  if (door.waiting) return createElement("div", { "data-chats-waiting": "" });
  return (
    <ChatWorkspace sidebar={door.sidebar} viewKey={door.activeChat}>
      {door.heading}
      {project ? <ProjectChatHeader project={project} /> : null}
      {door.pane}
      {project ? <div data-project-pane>{project.topic}</div> : null}
      {door.loungeCovered ? null : <div data-coach-pane="" />}
    </ChatWorkspace>
  );
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  session.signedIn = true;
  localStorage.clear();
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  state.fetchTrainings.mockReset().mockResolvedValue([arc("a", "Board pitch"), arc("b", "Team update"), arc("old", "Old", true)]);
  state.legacyRead.mockReset();
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

const row = (id: string) => host.querySelector<HTMLButtonElement>(`[data-chat-row="${id}"]`)!;
const click = (button: HTMLButtonElement) => act(async () => button.click());

describe("the chat workspace", () => {
  it("waits for auth without painting a stale destination", () => {
    session.signedIn = null;
    act(() => root.render(createElement(Surface, { onOpenProject: vi.fn() })));
    expect(host.querySelector("[data-chats-waiting]")).not.toBeNull();
    expect(host.textContent).not.toContain("Will");
  });

  it("opens any project directly from the chat list", async () => {
    const openProject = vi.fn();
    act(() => root.render(createElement(Surface, { onOpenProject: openProject })));
    await flush();
    expect(state.legacyRead).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain("New chat");
    expect(host.textContent).toContain("Board pitch");
    expect(host.textContent).toContain("Team update");
    expect(host.textContent).not.toContain("Old");
    expect(host.textContent).not.toContain("Start a new project");
    const workspace = host.querySelector("[data-chat-workspace]")!;
    const sidebar = workspace.querySelector(":scope > aside");
    const main = workspace.querySelector(":scope > [data-chat-main]");
    const projects = row("chat-1").closest("[data-own-chats]");
    expect(projects?.contains(row("b"))).toBe(true);
    expect(main?.querySelector("[data-coach-pane]")).not.toBeNull();

    await click(row("b"));
    expect(openProject).toHaveBeenCalledWith(expect.objectContaining({ arcId: "b" }));
    expect(row("b").getAttribute("aria-current")).toBe("page");
    expect(main?.querySelector("[data-project-pane]")?.textContent).toBe("Team update");
    expect(main?.querySelector("nav, select, aside")).toBeNull();

    await click(row("a"));
    expect(main?.querySelector("[data-project-pane]")?.textContent).toBe("Board pitch");
    await click(row("chat-1"));
    expect(main?.querySelector("[data-coach-pane]")).not.toBeNull();
    expect(workspace.querySelector(":scope > aside")).toBe(sidebar);
    expect(state.fetchTrainings).toHaveBeenCalledTimes(1);

    expect(host.querySelectorAll("[data-new-chat]")).toHaveLength(1);
  });

  it("uses the selected row’s avatar in the header and leaves archive management out of the sidebar", async () => {
    state.fetchTrainings.mockResolvedValue([arc("c", "Recording")]);
    act(() => root.render(createElement(Surface, { onOpenProject: vi.fn() })));
    await flush();
    expect(host.querySelector("aside")?.textContent).not.toContain("Archived chats");
    for (const [id, title] of [["chat-1", "New chat"], ["chat-2", "Ideas"], ["chat-3", "Rehearsal"], ["chat-1", "New chat"]]) {
      await click(row(id));
      const avatar = row(id).querySelector<HTMLElement>("[data-chat-letter]");
      const header = host.querySelector<HTMLElement>("[data-chat-header] [data-chat-letter]");
      expect(host.querySelector("[data-chat-name]")?.textContent).toBe(title);
      expect(avatar?.textContent).toBe(title[0]);
      expect(header?.textContent).toBe(avatar?.textContent);
      expect(header?.style.background).toBe(avatar?.style.background);
      expect(header?.style.color).toBe(avatar?.style.color);
    }
  });

  it("has no dedicated coach or Builder entry", async () => {
    act(() => root.render(createElement(Surface, { onOpenProject: vi.fn() })));
    await flush();
    expect(host.querySelector('[data-chat-row="speaking-coach"]')).toBeNull();
    expect(host.querySelector("[data-chat-sidebar-setup]")).toBeNull();
    expect(row("chat-1").textContent).toContain("New chat");
  });

  it("closes the mobile sidebar on selection and reopens it from the workspace icon", async () => {
    vi.mocked(window.matchMedia).mockReturnValue({ ...window.matchMedia(""), matches: false });
    act(() => root.render(createElement(Surface, { onOpenProject: vi.fn() })));
    await flush();
    const toggle = host.querySelector<HTMLButtonElement>("[data-chat-workspace] > button[aria-controls]")!;
    const sidebar = document.getElementById(toggle.getAttribute("aria-controls")!);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    await click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(sidebar?.contains(row("b"))).toBe(true);
    expect(sidebar?.textContent).not.toContain("Archived chats");
    await click(row("b"));
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(host.querySelector("[data-chat-main] [data-project-pane]")?.textContent).toBe("Team update");
    await click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(sidebar?.contains(row("a"))).toBe(true);
  });
});
