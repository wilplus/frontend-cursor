// @vitest-environment jsdom
/*
STORY    As a speaker, I want one chat list with all my active
         projects, so I can keep and practise projects concurrently.
OUTCOME  The home paints one New chat action immediately,
         then fills the stable project-index slot without blocking the shell.
         Polish app UI localises the fixed rows without translating project names.
PROVES   Opening a project is a local navigation callback; it never archives
         another project; the locale test keeps user-authored names byte-for-byte.
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LocaleSwitcher from "@/components/ui/LocaleSwitcher";
import UiLocaleProvider from "@/components/ui/UiLocaleProvider";
import { UI_LOCALE_STORAGE_KEY } from "@/lib/uiLocale";
import type { TrainingArc } from "@/services/api/trainings";

const api = vi.hoisted(() => ({
  fetchTrainings: vi.fn(),
  takeTrainings: vi.fn(),
  archiveProject: vi.fn(),
  requestProjectDeletion: vi.fn(),
  renameProject: vi.fn(),
  listOwnChats: vi.fn(),
  archiveOwnChat: vi.fn(),
}));
const pdf = vi.hoisted(() => ({ page: vi.fn() }));
vi.mock("../useUserId", () => ({ useUserId: () => "speaker" }));
vi.mock("@/services/api/trainings", () => ({ fetchTrainings: api.fetchTrainings }));
vi.mock("@/services/api/bootPrefetch", () => ({ takeTrainings: api.takeTrainings }));
vi.mock("@/services/api/projectArchive", () => ({ archiveProject: api.archiveProject }));
vi.mock("@/services/api/projectDeletion", () => ({ requestProjectDeletion: api.requestProjectDeletion }));
vi.mock("@/services/api/projectRename", () => ({ renameProject: api.renameProject }));
vi.mock("@/services/api/ownChats", async (original) => ({
  ...await original<typeof import("@/services/api/ownChats")>(),
  listOwnChats: api.listOwnChats,
  archiveOwnChat: api.archiveOwnChat,
  createOwnChat: vi.fn(),
  renameOwnChat: vi.fn(),
}));
vi.mock("../pdfSlides", () => ({
  PdfPage: (props: { url: string; pageIndex: number }) => {
    pdf.page(props);
    return createElement("canvas", {
      "data-pdf-page": String(props.pageIndex),
      "data-pdf-url": props.url,
    });
  },
}));

import ProductHome, { OwnChatList } from "./ProductHome";
import { openOwnChatNow, setOpenOwnChat } from "./loungePlace";
import { publishProjectTrainings } from "@/lib/willab/projectTrainings";

const arc = (
  arcId: string,
  topic: string,
  archived = false,
  coverRef: string | null = null,
): TrainingArc => ({
  arcId,
  topic,
  createdAt: null,
  takeCount: 0,
  takes: [],
  batchVerified: false,
  idealReady: false,
  bestPresentationArcId: arcId,
  coverRef,
  deletion: null,
  archived,
});

let root: Root;
let host: HTMLDivElement;
let intersectionCallback: IntersectionObserverCallback | null;
const observe = vi.fn();

class TestIntersectionObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];

  constructor(callback: IntersectionObserverCallback) {
    intersectionCallback = callback;
  }

  observe(target: Element): void {
    observe(target);
  }

  disconnect(): void {}
  unobserve(): void {}
  takeRecords(): IntersectionObserverEntry[] { return []; }
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  api.fetchTrainings.mockReset();
  api.takeTrainings.mockReset().mockImplementation(() => api.fetchTrainings());
  api.archiveProject.mockReset();
  api.requestProjectDeletion.mockReset();
  api.renameProject.mockReset();
  api.listOwnChats.mockReset().mockResolvedValue([]);
  api.archiveOwnChat.mockReset();
  pdf.page.mockReset();
  intersectionCallback = null;
  observe.mockReset();
  localStorage.clear();
  document.documentElement.lang = "en";
  delete document.documentElement.dataset.uiLocale;
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  document.documentElement.lang = "";
  delete document.documentElement.dataset.uiLocale;
});

const flush = () => act(async () => {
  await Promise.resolve();
  await Promise.resolve();
});

function button(label: string): HTMLButtonElement | undefined {
  return Array.from(document.querySelectorAll<HTMLButtonElement>("button"))
    .find((item) => item.textContent?.trim() === label || item.getAttribute("aria-label") === label);
}

async function renderHome(projects: TrainingArc[]) {
  api.fetchTrainings.mockResolvedValue(projects);
  act(() => root.render(createElement(ProductHome, {
    onOpenSpeaking: vi.fn(),
    onOpenProject: vi.fn(),
  })));
  await flush();
}

describe("Personal chat list", () => {
  it("reopens the selected conversation when the chat workspace remounts", async () => {
    const project = arc("board-pitch", "Board pitch");
    const chat = { id: "board-chat", title: project.topic, section: null, arcId: project.arcId, archived: false, lastUsedAt: null };
    const selectionKey = "willab.selected-personal-chat:speaker";
    const openProject = vi.fn();
    sessionStorage.setItem(selectionKey, chat.id);
    setOpenOwnChat(chat.id, project.arcId);
    try {
      await act(async () => root.render(createElement(OwnChatList, {
        chats: [chat], setChats: vi.fn(), projects: [project], setProjects: vi.fn(), activeChat: "coach",
        locale: "en", resumeChat: true, resumeOwner: "speaker", onOpenSpeaking: vi.fn(), onOpenProject: openProject,
      })));
      expect(openProject).toHaveBeenCalledExactlyOnceWith(project);
    } finally {
      await act(async () => root.render(null));
      setOpenOwnChat(null);
      sessionStorage.removeItem(selectionKey);
    }
  });

  it("ignores an old default Principles selection while keeping user titles, projects and renamed chats", async () => {
    const key = "willab.selected-personal-chat:speaker";
    const original = { id: "retired", title: "Principles", section: "principles", arcId: null };
    sessionStorage.setItem(key, original.id);
    setOpenOwnChat(original.id);
    api.listOwnChats.mockResolvedValue([
      original,
      { ...original, id: "empty", title: "" },
      { ...original, id: "ordinary", section: null },
      { ...original, id: "renamed", title: "My old notes" },
      { ...original, id: "linked", arcId: "linked-project" },
      { ...original, id: "archived", archived: true },
    ]);
    const open = vi.fn();
    try {
      await act(async () => root.render(<ProductHome activeChat="coach" resumeChat
        knownProjects={[arc("linked-project", "Pitch")]} onOpenProject={vi.fn()} onOpenSpeaking={open} />));
      const rows = [...host.querySelectorAll<HTMLButtonElement>("[data-chat-row]")];
      expect(rows.map(row => row.dataset.chatRow)).toEqual(["ordinary", "renamed", "linked"]);
      expect(openOwnChatNow()).toBe("ordinary");
      expect(sessionStorage.getItem(key)).toBe("ordinary");
      expect(open).not.toHaveBeenCalled();
      expect(api.archiveOwnChat).not.toHaveBeenCalled();
    } finally {
      await act(async () => root.render(null));
      setOpenOwnChat(null);
      sessionStorage.removeItem(key);
    }
  });

  it("keeps one new-chat action and hides retired Warm-up and Tset conversations", async () => {
    api.fetchTrainings.mockResolvedValue([]);
    await act(async () => root.render(createElement(ProductHome, {
      people: ["Warm-up", "Warm‑up", "Rozgrzewka", "Tset", "Ask Artur"].map((title, index) => ({
        id: `person-${index}`, kind: "team" as const, title, subtitle: "", last: null,
      })),
      onOpenPerson: vi.fn(), onOpenProject: vi.fn(), onOpenSpeaking: vi.fn(),
    })));
    expect(host.querySelectorAll("[data-new-chat]")).toHaveLength(1);
    expect(host.textContent).not.toContain("Warm-up");
    expect(host.textContent).not.toContain("Warm‑up");
    expect(host.textContent).not.toContain("Rozgrzewka");
    expect(host.textContent).not.toContain("Tset");
    const hosted = host.querySelector('[data-home-row="person-4"]');
    expect(hosted?.nextElementSibling).toBe(host.querySelector("[data-new-chat]"));
  });

  it("archives the former coach history and keeps the archive out of the sidebar", async () => {
    const former = { id: "history", title: "Speaking coach", section: "speaking", arcId: null, archived: false };
    const other = { id: "other", title: "Team update", section: null, arcId: null, archived: false };
    api.listOwnChats.mockResolvedValue([former, other]);
    api.archiveOwnChat.mockImplementation(async (_id: string, archived: boolean) => ({ ...former, archived }));
    await renderHome([]);
    expect(host.textContent).not.toContain("Speaking coach");
    const row = () => host.querySelector('[data-chat-row="history"]');
    expect(row()).not.toBeNull();
    act(() => button("More options for New chat")?.click());
    await act(async () => button("Archive")?.click());
    expect(api.archiveOwnChat).toHaveBeenLastCalledWith("history", true);
    expect(row()).toBeNull();
    expect(host.querySelector('[data-chat-row="other"]')).not.toBeNull();
    expect(host.querySelector('[data-chat-row="archived:history"]')).toBeNull();
    expect(host.querySelector('a[href="/account/data-consent#projects"]')).toBeNull();
  });

  it("opens a finished recording from the sidebar before its project is listed", async () => {
    api.fetchTrainings.mockResolvedValue([]);
    const onOpenPendingProject = vi.fn();
    const pending = { key: "upload-a", ownerId: "speaker", projectId: null,
      topic: "Board pitch", takeIndex: 1, startedAt: Date.now() };
    act(() => root.render(createElement(ProductHome, {
      activeChat: "pending:upload-a",
      pendingProjects: [pending],
      onOpenPendingProject,
      onOpenSpeaking: vi.fn(),
      onOpenProject: vi.fn(),
    })));
    const row = host.querySelector<HTMLButtonElement>('[data-chat-row="pending:upload-a"]');
    expect(row?.getAttribute("aria-current")).toBe("page");
    act(() => row?.click());
    expect(onOpenPendingProject).toHaveBeenCalledWith(pending);
    await flush();

    act(() => publishProjectTrainings([{ ...arc("actual-project", pending.topic), takes: [
      { sessionId: "take-a", takeIndex: 1, createdAt: null, hasSlides: false,
        feedbackAvailable: false, uploadKey: pending.key },
    ] }]));
    expect(host.querySelector('[data-chat-row="pending:upload-a"]')).toBeNull();
    expect(host.querySelector('[data-chat-row="actual-project"]')).not.toBeNull();
  });

  it("keeps the same shell while projects load", async () => {
    let resolve: (value: TrainingArc[]) => void = () => undefined;
    const projects = new Promise<TrainingArc[]>((done) => { resolve = done; });
    let loadChats: (chats: []) => void = () => undefined;
    api.listOwnChats.mockReturnValue(new Promise<[]>((done) => { loadChats = done; }));
    api.fetchTrainings.mockReturnValue(projects);
    act(() => root.render(createElement(ProductHome, {
      onOpenSpeaking: vi.fn(),
      onOpenProject: vi.fn(),
    })));
    expect(host.querySelector("[data-product-home-loading]")).toBeNull();
    expect(host.textContent).toContain("New chat");
    expect(host.querySelector("[data-chat-list-loading]")).not.toBeNull();
    const action = host.querySelector<HTMLButtonElement>("[data-new-chat]");
    const nav = action?.closest("nav");
    expect(host.querySelectorAll("[data-new-chat]")).toHaveLength(1);
    expect(action?.disabled).toBe(true);
    expect(host.querySelector('[data-chat-row="legacy-personal-chat"]')).toBeNull();
    expect(host.textContent).not.toContain("Board pitch");

    await act(async () => resolve([arc("a", "Board pitch"), arc("b", "Team update"), arc("old", "Old", true)]));
    expect(host.querySelector('[data-chat-row="a"]')).toBeNull();
    await act(async () => loadChats([]));
    await flush();
    expect(host.querySelector("[data-new-chat]")).toBe(action);
    expect(action?.disabled).toBe(false);
    expect(action?.closest("nav")).toBe(nav);
    expect(nav?.lastElementChild).toBe(action);
    expect(host.textContent).toContain("New chat");
    expect(host.textContent).toContain("Board pitch");
    expect(host.textContent).toContain("Team update");
    expect(host.textContent).not.toContain("Old");
    expect(host.textContent).not.toContain("Start a new project");
    expect(host.querySelector("[data-add-someone]")).toBeNull();
  });

  it("opens projects without an archive side effect", async () => {
    const open = vi.fn();
    api.fetchTrainings.mockResolvedValue([arc("a", "Board pitch"), arc("b", "Team update")]);
    act(() => root.render(createElement(ProductHome, {
      onOpenSpeaking: vi.fn(),
      onOpenProject: open,
    })));
    await flush();
    await act(async () => (host.querySelector('[data-home-row="b"] button') as HTMLButtonElement).click());
    expect(open).toHaveBeenCalledWith(expect.objectContaining({ arcId: "b" }));
  });

  it("keeps project controls within the coach group and floats the menu above the sidebar", async () => {
    await renderHome([arc("a", "Board pitch")]);

    const projectButton = host.querySelector('[data-chat-row="a"]');
    expect(projectButton?.closest("[data-own-chats]")).not.toBeNull();
    expect(button("More options for New chat")).toBeUndefined();
    expect(button("More options for Board pitch")).toBeDefined();
    expect(button("More options for Board pitch")?.parentElement?.parentElement?.classList.contains("isolate"))
      .toBe(false);

    await act(async () => button("More options for Board pitch")?.click());
    const menu = document.querySelector<HTMLElement>('[role="menu"]');
    expect(menu?.parentElement).toBe(document.body);
    expect(host.contains(menu)).toBe(false);
  });

  it("archives only the selected project and removes it without a reload", async () => {
    api.archiveProject.mockResolvedValue(true);
    await renderHome([arc("a", "Board pitch"), arc("b", "Team update")]);

    await act(async () => button("More options for Board pitch")?.click());
    await act(async () => button("Archive")?.click());
    await flush();

    expect(api.archiveProject).toHaveBeenCalledWith("a");
    expect(host.querySelector('[data-chat-row="a"]')).toBeNull();
    expect(host.querySelector('[data-chat-row="b"]')).not.toBeNull();
  });

  it("renames the selected project in place after the server accepts it", async () => {
    api.renameProject.mockResolvedValue("Customer keynote");
    await renderHome([arc("a", "Board pitch")]);

    await act(async () => button("More options for Board pitch")?.click());
    await act(async () => button("Edit")?.click());
    const input = document.querySelector<HTMLInputElement>('input[aria-label="Edit Board pitch"]');
    expect(input).not.toBeNull();
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(input, "Customer keynote");
      input?.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => button("Edit")?.click());
    await flush();

    expect(api.renameProject).toHaveBeenCalledWith("a", "Customer keynote");
    expect(host.textContent).toContain("Customer keynote");
    expect(host.textContent).not.toContain("Board pitch");
  });

  it("keeps rename pending in the row and shows success before closing it", async () => {
    let resolveRename: (name: string | null) => void = () => undefined;
    api.renameProject.mockReturnValue(new Promise<string | null>((resolve) => { resolveRename = resolve; }));
    await renderHome([arc("a", "Board pitch")]);

    await act(async () => button("More options for Board pitch")?.click());
    await act(async () => button("Edit")?.click());
    const input = host.querySelector<HTMLInputElement>("[data-project-name-input]");
    expect(input).not.toBeNull();
    await act(async () => button("Edit")?.click());
    expect(input?.disabled).toBe(true);
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Loading");

    await act(async () => resolveRename("Customer keynote"));
    await flush();
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Saved");
    expect(host.textContent).toContain("Customer keynote");
  });

  it("keeps the inline editor and shows the server error", async () => {
    api.renameProject.mockResolvedValue(null);
    await renderHome([arc("a", "Board pitch")]);

    await act(async () => button("More options for Board pitch")?.click());
    await act(async () => button("Edit")?.click());
    await act(async () => button("Edit")?.click());
    await flush();

    expect(host.querySelector("[data-project-edit-row]")).not.toBeNull();
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("Couldn't edit. Try again.");
  });

  it("keeps the project row and announces an archive failure", async () => {
    api.archiveProject.mockResolvedValue(false);
    await renderHome([arc("a", "Board pitch")]);

    await act(async () => button("More options for Board pitch")?.click());
    await act(async () => button("Archive")?.click());
    await flush();

    expect(host.querySelector('[data-chat-row="a"]')).not.toBeNull();
    expect(document.body.textContent).toContain("Couldn't archive. Try again.");
  });

  it("offers edit, red archive and scoped data actions in the chat menu", async () => {
    await renderHome([arc("a", "Board pitch")]);
    await act(async () => button("More options for Board pitch")?.click());
    const menu = document.querySelector<HTMLElement>('[role="menu"]');
    expect([...menu!.querySelectorAll("button")].map((item) => item.textContent?.trim())).toEqual(["Edit", "Archive", "Chat data"]);
    expect(button("Archive")?.classList.contains("text-record")).toBe(true);
    expect(api.requestProjectDeletion).not.toHaveBeenCalled();
  });

  it("does not expose management actions for a project already pending deletion", async () => {
    await renderHome([
      Object.assign(arc("a", "Board pitch"), {
        deletion: { state: "pending", dueAt: null, cancellable: true },
      }),
    ]);

    expect(host.textContent).toContain("Deletion pending");
    expect(button("More options for Board pitch")).toBeUndefined();
    expect((host.querySelector('[data-chat-row="a"]') as HTMLButtonElement | null)?.disabled).toBe(true);
  });

  it("keeps a deckless project's palette background stable across renders", async () => {
    api.fetchTrainings.mockResolvedValue([arc("stable-project", "Board pitch")]);
    const props = {
      onOpenSpeaking: vi.fn(),
      onOpenProject: vi.fn(),
    };
    act(() => root.render(createElement(ProductHome, props)));
    await flush();

    const first = host.querySelector<HTMLElement>('[data-project-icon="stable-project"]');
    expect(first?.dataset.projectIconSource).toBe("palette");
    const firstTone = first?.style.backgroundColor;
    expect([
      "rgb(36, 79, 197)",
      "rgb(255, 106, 20)",
      "rgb(232, 163, 23)",
    ]).toContain(firstTone);
    expect(pdf.page).not.toHaveBeenCalled();

    act(() => root.render(createElement(ProductHome, { ...props })));
    const second = host.querySelector<HTMLElement>('[data-project-icon="stable-project"]');
    expect(second?.style.backgroundColor).toBe(firstTone);
  });

  it("does not mount a deck preview until its project icon enters the viewport", async () => {
    vi.stubGlobal("IntersectionObserver", TestIntersectionObserver);
    const coverRef = "https://slides.example.test/board-pitch.pdf";
    api.fetchTrainings.mockResolvedValue([
      arc("deck-project", "Board pitch", false, coverRef),
    ]);
    act(() => root.render(createElement(ProductHome, {
      onOpenSpeaking: vi.fn(),
      onOpenProject: vi.fn(),
    })));
    await flush();
    const icon = host.querySelector<HTMLElement>('[data-project-icon="deck-project"]');
    expect(icon?.dataset.projectIconSource).toBe("slide");
    expect(icon?.style.backgroundColor).toMatch(/^rgb\(/);
    expect(observe).toHaveBeenCalledWith(icon);
    expect(pdf.page).not.toHaveBeenCalled();

    await act(async () => {
      intersectionCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
      await Promise.resolve();
    });

    expect(icon?.querySelector(
      '[data-pdf-url="https://slides.example.test/board-pitch.pdf"][data-pdf-page="0"]',
    )).not.toBeNull();
    expect(pdf.page).toHaveBeenCalledWith(expect.objectContaining({
      url: coverRef,
      pageIndex: 0,
    }));
  });

  it("loads page one when IntersectionObserver is unavailable", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const coverRef = "https://slides.example.test/no-observer.pdf";
    api.fetchTrainings.mockResolvedValue([
      arc("fallback-project", "Team update", false, coverRef),
    ]);
    act(() => root.render(createElement(ProductHome, {
      onOpenSpeaking: vi.fn(),
      onOpenProject: vi.fn(),
    })));
    await flush();

    expect(pdf.page).toHaveBeenCalledWith(expect.objectContaining({
      url: coverRef,
      pageIndex: 0,
    }));
  });

  it("uses Polish fixed navigation while leaving project names unchanged", async () => {
    document.documentElement.lang = "pl";
    api.fetchTrainings.mockResolvedValue([arc("a", "English board pitch")]);
    act(() => root.render(createElement(ProductHome, {
      onOpenSpeaking: vi.fn(),
      onOpenProject: vi.fn(),
    })));
    await flush();

    expect(host.textContent).toContain("Nowy czat");
    expect(host.textContent).not.toContain("Rozpocznij nowy projekt");
    expect(host.textContent).toContain("English board pitch");
    expect(host.textContent).not.toContain("Start a new project");
  });

  it("uses the server-resolved locale on the first mounted render", async () => {
    localStorage.setItem(UI_LOCALE_STORAGE_KEY, "en");
    api.fetchTrainings.mockResolvedValue([arc("a", "English board pitch")]);

    act(() => root.render(
      createElement(
        UiLocaleProvider,
        { initialLocale: "pl" },
        createElement(LocaleSwitcher),
        createElement(ProductHome, {
          onOpenSpeaking: vi.fn(),
          onOpenProject: vi.fn(),
        }),
      ),
    ));

    expect(host.querySelector('[aria-label="Use Polish"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(host.querySelector('[role="status"]')?.textContent).toBe("Wczytywanie");
    await flush();
    expect(host.textContent).toContain("Nowy czat");
    expect(host.textContent).toContain("English board pitch");
  });

  it("propagates a manual locale choice through an already-mounted screen", async () => {
    api.fetchTrainings.mockResolvedValue([arc("a", "English board pitch")]);

    act(() => root.render(
      createElement(
        UiLocaleProvider,
        { initialLocale: "en" },
        createElement(LocaleSwitcher),
        createElement(ProductHome, {
          onOpenSpeaking: vi.fn(),
          onOpenProject: vi.fn(),
        }),
      ),
    ));
    await flush();
    const mountedHome = host.querySelector("[data-product-home]");
    expect(host.textContent).toContain("New chat");

    act(() => (host.querySelector('[aria-label="Use Polish"]') as HTMLButtonElement).click());

    expect(host.querySelector("[data-product-home]")).toBe(mountedHome);
    expect(host.textContent).toContain("Nowy czat");
    expect(host.textContent).not.toContain("Rozpocznij nowy projekt");
    expect(host.textContent).toContain("English board pitch");
    expect(localStorage.getItem(UI_LOCALE_STORAGE_KEY)).toBe("pl");
    expect(document.documentElement.lang).toBe("pl");
    expect(document.documentElement.dataset.uiLocale).toBe("pl");
  });
});
