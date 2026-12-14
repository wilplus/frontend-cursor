// @vitest-environment jsdom
/*
STORY    As the founder, I want the AI page to start from real recordings, so that finishing one moment keeps the answer and opens the next.
OUTCOME
  O1  The list shows Internal and External, and Upload adds an External recording. The file stays visible through upload and processing. Failed uploads can be retried. There is no progress bar.
  O2  Confirm saves the blind answer before Rewrite, keeps the trim on retry and advances immediately for can't tell.
  O3  Finishing the last moment of a recording opens the first moment of the next recording.
  O4  No and Skip persist separately. A failed Skip stays on the same moment.
PROVES   O1 -> "the list names the source and an upload is external"
         O2 -> "confirming a label keeps one answer and opens the next moment", "waits for the saved label", "the saved cause stays in the queue", "saves two fragments with distinct causes in one review"
         O3 -> "finishing a recording opens the next recording"
         O4 -> "saves Skip separately from No and advances only on success", "reopens a skipped moment and replaces it with No"
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AiReviewQueue from "./AiReviewQueue";
import AdminMenu from "../AdminMenu";
import { liveClient, type AiMoment, type AiOpen, type AiPageClient, type AiRecording, type AiSave } from "./aiPage";

vi.mock("@/lib/api/auth-client", () => ({ getAuthToken: async () => "test-session" }));
vi.mock("next/navigation", () => ({ usePathname: () => "/admin/ai" }));
vi.mock("@/components/Logo", () => ({ default: () => null }));

let container: HTMLDivElement;
let root: Root;

const TAKE = "11111111-1111-1111-1111-111111111111";
const BOARD = "22222222-2222-2222-2222-222222222222";

function moment(id: string, start: number, end: number, cause: string | null = null): AiMoment {
  return {
    id, start_ms: start * 1000, end_ms: end * 1000, rules: "vv-picker-1",
    trembling: cause ? "yes" : null, cause,
  };
}

const RECORDINGS: AiRecording[] = [
  { id: TAKE, title: "Take 4", length_ms: 134000, source: "internal", labeled: 2, moments: 5 },
  { id: BOARD, title: "board-meeting.m4a", length_ms: 362000, source: "external", labeled: 0, moments: 4 },
];

const MOMENTS: Record<string, AiMoment[]> = {
  [TAKE]: [
    moment("t4-1", 4, 11, "breath_and_pause"),
    moment("t4-2", 22, 31, "searching"),
    moment("t4-3", 41, 55),
    moment("t4-4", 70, 78),
    moment("t4-5", 100, 112),
  ],
  [BOARD]: [
    moment("u1-1", 18, 27),
    moment("u1-2", 64, 76),
    moment("u1-3", 160, 171),
    moment("u1-4", 252, 260),
  ],
};

let hold: (() => void) | null = null;

function client(): AiPageClient & { saved: AiSave[]; rows: AiRecording[] } {
  const saved: AiSave[] = [];
  const rows = RECORDINGS.map((row) => ({ ...row }));
  return {
    saved,
    rows,
    recordings: async () => rows.map((row) => ({ ...row })),
    open: async (id): Promise<AiOpen> => ({
      id,
      playback: { url: "https://audio.example/take.m4a", duration_ms: id === TAKE ? 134000 : 362000 },
      moments: MOMENTS[id] ?? [moment("new", 0, 7)],
    }),
    save: async (body) => {
      saved.push(body);
    },
    upload: async (file) => {
      await new Promise<void>((resolve) => {
        hold = resolve;
      });
      rows.unshift({
        id: "33333333-3333-3333-3333-333333333333",
        title: file.name, length_ms: 68000, source: "external", labeled: 0, moments: 0,
      });
      return rows[0].id;
    },
  };
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function show(page: AiPageClient) {
  await act(async () => {
    root.render(createElement(AiReviewQueue, { client: page }));
  });
}

async function press(text: string) {
  const node = [...container.querySelectorAll("button")].find((button) => button.textContent?.includes(text));
  if (!node) throw new Error(`missing ${text}`);
  await act(async () => {
    node.click();
  });
}

async function finishCards() {
  await press("Next");
  await press("Next");
  await press("Next");
}

async function selectFile() {
  const input = container.querySelector("input[type=file]");
  if (!(input instanceof HTMLInputElement)) throw new Error("missing upload");
  const file = new File(["a"], "uploaded-clip.m4a", { type: "audio/mp4" });
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

describe("the recording list", () => {
  it("shares the verified queue request with a returning admin menu and falls back on failure", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(Response.json({ recordings: RECORDINGS }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }));
    vi.stubGlobal("fetch", fetcher);
    localStorage.setItem("willab:admin-confirmed:v2", "1");
    try {
      const mount = (key: string) => act(async () => {
        root.render(<AdminMenu key={key}><AiReviewQueue /></AdminMenu>);
      });
      await mount("allowed");
      expect(container.textContent).toContain("board-meeting.m4a");
      expect(container.querySelector("nav")).not.toBeNull();
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(fetcher.mock.calls[0][1].headers.get("Authorization")).toBe("Bearer test-session");

      await mount("denied");
      expect(container.textContent).not.toContain("board-meeting.m4a");
      expect(container.querySelector("nav")).toBeNull();
      expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
        "/api/v2/admin/ai-page", "/api/v2/admin/ai-page", "/api/v2/admin/whoami",
      ]);
      expect(localStorage.getItem("willab:admin-confirmed:v2")).toBeNull();
    } finally {
      localStorage.removeItem("willab:admin-confirmed:v2");
    }
  });

  it("reuses a short recording across moments only while that row and signed link are current", async () => {
    const fetcher = vi.fn(async () => new Response(new ArrayBuffer(16)));
    vi.stubGlobal("fetch", fetcher);
    vi.stubGlobal("OfflineAudioContext", class {
      async decodeAudioData() {
        return { duration: 134, sampleRate: 10, getChannelData: () => new Float32Array(1340) };
      }
    });
    const start = vi.fn();
    const stop = vi.fn();
    const close = vi.fn();
    const suspend = vi.fn(async () => {});
    const created = vi.fn();
    vi.stubGlobal("AudioContext", class {
      constructor() { created(); }
      currentTime = 0;
      async resume() {}
      suspend = suspend;
      close = close;
      createBufferSource() { return { connect: vi.fn(), start, stop }; }
    });
    const play = async () => {
      await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Play"]')!.click());
    };
    vi.useFakeTimers();
    await show(client());
    await press("Take 4");
    await press("0:04–0:11");
    expect(created).not.toHaveBeenCalled();
    await play();
    await press("No");
    expect(stop).toHaveBeenCalledTimes(1);
    expect(suspend).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("0:22–0:31");
    await play();
    expect(start.mock.calls).toEqual([[0, 4, 7], [0, 22, 9]]);
    expect(created).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);

    await press("Take 4"); // back to the expanded row
    await press("Take 4"); // collapse
    expect(close).toHaveBeenCalledTimes(1);
    await press("Take 4");
    await press("0:04–0:11");
    expect(fetcher).toHaveBeenCalledTimes(2);
    act(() => { vi.advanceTimersByTime(300_001); });
    await press("No");
    expect(fetcher).toHaveBeenCalledTimes(3);

    await press("Take 4");
    await press("board-meeting.m4a");
    await press("0:18–0:27");
    expect(fetcher).toHaveBeenCalledTimes(3); // long recordings still stream
  });

  it("shares one authenticated open while loading and lets a failed open retry", async () => {
    let finish!: (response: Response) => void;
    const fetcher = vi.fn()
      .mockResolvedValueOnce(Response.json({ recordings: RECORDINGS }))
      .mockImplementationOnce(() => new Promise<Response>((resolve) => { finish = resolve; }))
      .mockResolvedValueOnce(Response.json(await client().open(TAKE)));
    vi.stubGlobal("fetch", fetcher);
    await show(liveClient);
    await press("Take 4");
    await press("Take 4");
    await press("Take 4");
    expect(fetcher).toHaveBeenCalledTimes(2);
    const [url, init] = fetcher.mock.calls[1];
    expect(url).toBe(`/api/v2/admin/ai-page/${TAKE}`);
    expect(init.headers.get("Authorization")).toBe("Bearer test-session");
    expect(init.cache).toBe("no-store");
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    await act(async () => { finish(new Response(null, { status: 503 })); });
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
    await press("Take 4");
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(container.textContent).toContain("0:04–0:11");
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it("names the source and an upload is external", async () => {
    const page = client();
    await show(page);
    expect(container.textContent).toContain("Internal");
    expect(container.textContent).toContain("External");
    expect(container.textContent).toContain("Take 4");
    expect(container.textContent).toContain("board-meeting.m4a");
    expect(container.textContent).not.toContain("of 12");
    expect(container.querySelector("progress")).toBeNull();
    vi.useFakeTimers();
    const status = vi.fn()
      .mockResolvedValueOnce(Response.json({ status: "processing" }))
      .mockResolvedValueOnce(Response.json({ status: "ready" }));
    vi.stubGlobal("fetch", status);
    await selectFile();
    const button = [...container.querySelectorAll("button")].find((item) => item.textContent?.includes("Upload"));
    expect(button?.getAttribute("aria-busy")).toBe("true");
    expect(button?.hasAttribute("disabled")).toBe(true);
    expect(container.querySelector(".animate-spin")).not.toBeNull();
    expect(container.querySelector("progress")).toBeNull();
    const feedback = container.querySelector('[role="status"]');
    expect(feedback?.textContent).toContain("uploaded-clip.m4a");
    expect(feedback?.textContent).toContain("Uploading…");
    await act(async () => {
      hold?.();
    });
    expect(button?.getAttribute("aria-busy")).toBeNull();
    expect(feedback?.textContent).toContain("Uploaded · Processing…");
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(status.mock.calls[0][0]).toBe(`/api/v2/coach/training-imports/${page.rows[0].id}`);
    expect(feedback?.textContent).toContain("Processing…");
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(feedback?.textContent).toBe("");
    const added = [...container.querySelectorAll("section")].find((section) => section.textContent?.includes("uploaded-clip.m4a"));
    expect(added?.textContent).toContain("External");
    expect(added?.textContent).toContain("0 of 1");
  });

  it("allows another attempt after a failed upload", async () => {
    const page = client();
    page.upload = vi.fn().mockRejectedValue(new Error("network"));
    await show(page);
    await selectFile();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Upload failed");
    expect(container.querySelector("button")?.disabled).toBe(false);
    await selectFile();
    expect(page.upload).toHaveBeenCalledTimes(2);
  });

  it("confirming a label keeps one answer and opens the next moment", async () => {
    const page = client();
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Confirm fragment");
    await press("searching");
    await press("Confirm label");
    expect(container.textContent).toContain("Coaching");
    expect(page.saved).toHaveLength(1);
    await finishCards();
    expect(page.saved).toHaveLength(1);
    expect(page.saved[0]).toMatchObject({
      recordingId: TAKE, momentId: "t4-3", trembling: "yes", cause: "searching",
    });
    expect(JSON.stringify(page.saved[0])).not.toMatch(/score|suggestion|measure|pattern/);
    expect(container.textContent).toContain("Trembling?");
    expect(container.textContent).toContain("Take 4 · 1:10–1:18");
  });

  it("saves two fragments with distinct causes in one review", async () => {
    const page = client();
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    const end = container.querySelector<HTMLInputElement>("[data-end]")!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(end, "3.5");
      end.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await press("Confirm fragment");
    await press("searching");
    await press("+ Fragment");
    expect(page.saved).toHaveLength(0);
    await press("Confirm fragment");
    await press("can't tell");
    await press("Confirm label");
    expect(page.saved).toHaveLength(1);
    expect(page.saved[0].fragments).toEqual([
      { id: expect.any(String), start_ms: 41000, end_ms: 44500, cause: "searching" },
      { id: expect.any(String), start_ms: 44500, end_ms: 55000, cause: "can't tell" },
    ]);
    const ids = page.saved[0].fragments!.map(part => part.id);
    expect(new Set(ids).size).toBe(2);
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ saved: true }));
    vi.stubGlobal("fetch", fetcher);
    await liveClient.save(page.saved[0]);
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({
      moment_id: "t4-3", trembling: "yes", fragments: page.saved[0].fragments,
    });
    expect(container.textContent).toContain("Coaching");
    await finishCards();
    expect(page.saved).toHaveLength(1);
  });

  it("waits for the saved label, keeps the trim on retry and bypasses Rewrite for can't tell", async () => {
    const page = client();
    let finish!: () => void;
    page.save = vi.fn().mockRejectedValueOnce(new Error("network"))
      .mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    const start = container.querySelector<HTMLInputElement>("[data-start]")!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(start, "1.25");
      start.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await press("Confirm fragment");
    await press("can't tell");
    await press("Confirm label");
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    expect(container.querySelector('[aria-pressed="true"]')?.textContent).toBe("can't tell");
    await press("Confirm label");
    await press("Confirm label");
    expect(page.save).toHaveBeenCalledTimes(2);
    expect(page.save).toHaveBeenLastCalledWith({
      recordingId: TAKE, momentId: "t4-3", trembling: "yes", cause: "can't tell",
      fragmentStartMs: 42250, fragmentEndMs: 55000,
      fragments: [{ id: expect.any(String), start_ms: 42250, end_ms: 55000, cause: "can't tell" }],
    });
    expect(container.textContent).not.toContain("Trembling?");
    await act(async () => finish());
    expect(container.textContent).toContain("Take 4 · 1:10–1:18");
    expect(container.querySelector("[data-card]")).toBeNull();
  });

  it("the saved cause stays in the queue when leaving Rewrite early", async () => {
    const page = client();
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Confirm fragment");
    await press("hard word");
    await press("Confirm label");
    await press("Take 4");
    expect(container.textContent).toContain("hard word");
    expect(page.saved.map((row) => row.cause)).toEqual(["hard_word"]);
  });

  it("opens the next recording after the last moment", async () => {
    const page = client();
    await show(page);
    await press("Take 4");
    await press("1:40–1:52");
    await press("Yes");
    await press("Confirm fragment");
    await press("searching");
    await press("Confirm label");
    await finishCards();
    expect(container.textContent).toContain("Trembling?");
    expect(container.textContent).toContain("board-meeting.m4a · 0:18–0:27");
  });

  it("reopens a skipped moment and replaces it with No", async () => {
    const page = client();
    const saved = await page.open(TAKE);
    page.open = async () => ({
      ...saved,
      moments: saved.moments.map((row) => row.id === "t4-3" ? { ...row, trembling: "skip" as const } : row),
    });
    await show(page);
    await press("Take 4");
    expect(container.textContent).toContain("0:41–0:55Skip");
    expect(container.textContent).toContain("3 of 5");
    await press("0:41–0:55");
    await press("No");
    expect(page.saved).toEqual([{ recordingId: TAKE, momentId: "t4-3", trembling: "no" }]);
    await press("Take 4");
    expect(container.textContent).not.toContain("0:41–0:55Skip");
    expect(container.textContent).toContain("3 of 5");
  });

  it("saves Skip separately from No and advances only on success", async () => {
    const page = client();
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("No");
    expect(page.saved).toEqual([{ recordingId: TAKE, momentId: "t4-3", trembling: "no" }]);
    expect(container.textContent).toContain("Take 4 · 1:10–1:18");
    const save = vi.spyOn(page, "save").mockRejectedValueOnce(new Error("offline"));
    await press("Skip");
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    expect(container.textContent).toContain("Take 4 · 1:10–1:18");
    await press("Skip");
    expect(save).toHaveBeenLastCalledWith({ recordingId: TAKE, momentId: "t4-4", trembling: "skip" });
    expect(page.saved).toHaveLength(2);
    expect(container.textContent).toContain("Take 4 · 1:40–1:52");
    await press("Take 4");
    expect(container.textContent).toContain("1:10–1:18Skip");
    expect(container.textContent).toContain("4 of 5");
  });
});
