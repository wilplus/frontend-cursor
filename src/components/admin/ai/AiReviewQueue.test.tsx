// @vitest-environment jsdom
/*
STORY    As the founder, I want the AI page to start from real recordings, so that finishing one moment keeps the answer and opens the next.
OUTCOME
  O1  The list shows Internal and External, and Upload adds an External recording. The file stays visible through upload and processing. Failed uploads can be retried. There is no progress bar.
  O2  Confirming a cause requests the picker for that fragment. Command Enter activates the current confirmation without making a blind choice. The final save keeps separate drafts and corrections and opens the next moment.
  O3  Finishing the last moment of a recording opens the first moment of the next recording.
  O4  No and Skip persist separately. A failed Skip stays on the moment. Back keeps the previous answer.
PROVES   O1 -> "the list names the source and an upload is external"
         O2 -> "uses Command Enter for the current review step", "accepts the current coaching edit", "asks the picker after the checkpoint", "automatically groups matching interventions", "resumes a confirmed fragment", "refreshes after a stale checkpoint"
         O3 -> "finishing a recording opens the next recording"
         O4 -> "No advances and Back leaves the next moment unlabeled", "saves Skip separately from No and advances only on success", "reopens a skipped moment and replaces it with No"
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
    propose: vi.fn(async () => null),
    confirmCause: async (_id, _moment, state) => state,
    listen: async ({trembling}) => ({answer: trembling, words: [], ranges: []}),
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
    speakers: async () => [],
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
  const node = [...container.querySelectorAll("button,label")].find((button) => button.textContent?.includes(text)) as HTMLElement | undefined;
  if (!node) throw new Error(`missing ${text}`);
  await act(async () => {
    node.click();
  });
}

function writeNote(value: string) {
  const box = container.querySelector("textarea");
  if (!box) throw new Error("Missing comment");
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(box, value);
    box.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function finishFragment() {
  await press("searching");
  await press("Confirm label");
  writeNote("Land on Friday.");
  await press("Use coaching");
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

async function chooseNew(name: string) {
  await press("New speaker");
  const input = container.querySelector<HTMLInputElement>('[aria-label="Name or alias"]')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, name);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("the recording list", () => {
  it("keeps the file local through cancel and chooses a same-name speaker by ID only", async () => {
    const page = client();
    const speakers = ["12345678", "abcd1234"].map(prefix => ({
      name: "Sam", id: prefix + "-8875-4877-8fa5-e52f00992571",
    }));
    page.speakers = async () => speakers;
    const upload = vi.spyOn(page, "upload");
    await show(page);
    await selectFile();
    expect(container.textContent).toContain("Who is speaking?");
    await press("Upload");
    await chooseNew("   ");
    await press("Upload");
    await press("Cancel");
    expect(upload).not.toHaveBeenCalled();
    await selectFile();
    await chooseNew("Sam");
    await press("Existing speaker");
    const select = container.querySelector("select")!;
    expect(select.value).toBe("");
    expect(select.textContent).toContain("Sam · abcd1234");
    await press("Upload");
    expect(upload).not.toHaveBeenCalled();
    act(() => {
      select.value = speakers[1].id;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await press("Upload");
    expect(upload).toHaveBeenCalledWith(expect.any(File), { id: speakers[1].id }, expect.any(String));
  });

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
    expect(container.textContent).toContain("Trembling?");
    await play();
    expect(start.mock.calls).toEqual([[0, 4, 7], [0, 22, 9]]);
    expect(created).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);

    await press("Back"); // back to the expanded row
    await press("Take 4"); // collapse
    expect(close).toHaveBeenCalledTimes(1);
    await press("Take 4");
    await press("0:04–0:11");
    expect(fetcher).toHaveBeenCalledTimes(2);
    act(() => { vi.advanceTimersByTime(300_001); });
    await press("No");
    expect(fetcher).toHaveBeenCalledTimes(3);

    await press("Back");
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
    await chooseNew("Sam");
    await press("Upload");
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
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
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
    await chooseNew("Sam");
    await press("Upload");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Upload failed");
    expect(container.querySelector("button")?.disabled).toBe(false);
    await press("Upload");
    expect(page.upload).toHaveBeenCalledTimes(2);
    expect(vi.mocked(page.upload).mock.calls[0]).toEqual(vi.mocked(page.upload).mock.calls[1]);
  });

  it("saves Hard word directly and lets a second tap retry a failed save", async () => {
    const page = client();
    page.confirmCause = vi.fn().mockRejectedValueOnce(new Error("offline")).mockImplementation(page.confirmCause);
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Confirm fragment");
    await press("searching");
    expect(page.confirmCause).not.toHaveBeenCalled();
    await press("hard word");
    expect(page.confirmCause).toHaveBeenCalledTimes(1);
    expect(page.propose).not.toHaveBeenCalled();
    expect(container.textContent).not.toContain("Confirm label");
    expect(container.querySelector('[aria-pressed="true"]')?.textContent).toBe("hard word");
    expect(container.querySelector("textarea")).toBeNull();
    expect(container.querySelector('[role="alert"]')).toBeTruthy();
    await press("hard word");
    expect(page.confirmCause).toHaveBeenCalledTimes(2);
    expect(page.confirmCause).toHaveBeenLastCalledWith(TAKE, "t4-3", expect.objectContaining({
      fragments: [expect.objectContaining({ cause: "hard_word", start_ms: 41000, end_ms: 55000 })],
    }));
    expect(container.querySelector("textarea")).toBeTruthy();
    expect(page.saved).toHaveLength(0);
  });

  it("keeps an uncertain cause without offering or accepting writer text", async () => {
    const page = client();
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Confirm fragment");
    expect(container.textContent?.match(/can['’]t tell/gi)).toHaveLength(1);
    await press("Can’t tell");
    expect(page.propose).not.toHaveBeenCalled();
    expect(page.saved[0].fragments).toMatchObject([{ kind: "skip", cause: "can't tell", comment: "" }]);
    expect(container.querySelector("textarea")).toBeNull();
  });

  it("commits the first drag before Yes and keeps its server ID through the final review", async () => {
    const page = client();
    const mark = { start_ms: 42000, end_ms: 44000 };
    page.listen = vi.fn(async () => ({
      answer: "yes" as const, words: [], ranges: [], mark: { id: "first", ...mark },
    }));
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    const track = container.querySelector('[aria-label="Seek"]')!.parentElement!;
    track.getBoundingClientRect = () => new DOMRect(100, 0, 700, 44);
    track.setPointerCapture = vi.fn();
    act(() => {
      track.dispatchEvent(new PointerEvent("pointerdown", { clientX: 250, bubbles: true, isPrimary: true }));
      track.dispatchEvent(new PointerEvent("pointerup", { clientX: 150, bubbles: true, isPrimary: true }));
    });
    expect(page.listen).not.toHaveBeenCalled();
    await press("Yes");
    expect(page.listen).toHaveBeenCalledWith({ recordingId: TAKE, momentId: "t4-3", trembling: "yes", mark });
    await press("Confirm fragment");
    await press("hard word");
    await press("Skip");
    expect(page.saved).toMatchObject([{ trembling: "yes", review: { choices: {}, complete: true },
      fragments: [{ ...mark, id: "first", cause: "hard_word" }] }]);
  });

  it("requires a fresh judgment when every suggestion is rejected", async () => {
    const page = client();
    page.listen = async () => ({
      answer: "yes", words: [], ranges: [{ id: "p1", start_ms: 42000, end_ms: 46000 }],
    });
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Leave out");
    await press("Reject");
    await press("Trembling?");
    expect(page.saved).toHaveLength(0);
    await press("No");
    expect(page.saved).toMatchObject([{ trembling: "no", review: { choices: { p1: "reject" } } }]);
  });

  it("uses Command Enter for the current review step without choosing a judgment or cause", async () => {
    const page = client();
    page.listen = vi.fn(async () => ({
      answer: "yes" as const, words: [], ranges: [{ id: "p1", start_ms: 42000, end_ms: 46000 }],
    }));
    const confirm = async () => {
      await act(async () => {
        document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", metaKey: true, bubbles: true }));
      });
    };
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await confirm();
    expect(page.listen).not.toHaveBeenCalled();
    await press("Yes");
    await confirm();
    expect(container.textContent).toContain("All marked");
    await confirm();
    expect(container.textContent).toContain("Cause");
    await confirm();
    expect(page.propose).not.toHaveBeenCalled();
    await press("breath/pause");
    await confirm();
    const select = container.querySelector("select")!;
    act(() => {
      select.value = "rephrase";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    writeNote("We start on Monday.");
    await confirm();
    expect(page.saved).toHaveLength(1);
    expect(page.saved[0].fragments).toMatchObject([{ kind: "rephrase", comment: "We start on Monday." }]);
  });

  it("accepts the current coaching edit with Command Enter and leaves Enter for new lines", async () => {
    const page = client();
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Confirm fragment");
    await press("hard word");
    const box = container.querySelector("textarea")!;
    const enter = async (options: KeyboardEventInit) => {
      const key = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...options });
      await act(async () => { box.dispatchEvent(key); });
      return key.defaultPrevented;
    };
    writeNote("  ");
    await enter({ metaKey: true });
    writeNote("Pause here.");
    expect(await enter({})).toBe(false);
    await enter({ metaKey: true, repeat: true });
    expect(page.saved).toHaveLength(0);
    expect(await enter({ metaKey: true })).toBe(true);
    expect(page.saved).toHaveLength(1);
    expect(page.saved[0].fragments).toMatchObject([{ kind: "coaching", comment: "Pause here." }]);
    expect(container.textContent).toContain("Trembling?");
  });

  it("asks the picker after the checkpoint and keeps the selected draft apart from its correction", async () => {
    const page = client();
    const fetcher = vi.fn(async (url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      if (body.action === "confirm_cause") return Response.json({ saved: true, checkpoint: body });
      return Response.json({ proposal: {
        proposal_id: "p1", fragment_id: body.fragment_id, start_ms: 41000, end_ms: 55000,
        kind: "coaching", text: "Pause before Friday.",
        cards: { coaching: "Pause before Friday.", rephrase: "We finish on Friday." },
      } });
    });
    vi.stubGlobal("fetch", fetcher);
    await show({ ...page, confirmCause: liveClient.confirmCause, propose: liveClient.propose });
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Confirm fragment");
    await press("searching");
    expect(fetcher).not.toHaveBeenCalled();
    await press("Confirm label");
    expect(fetcher).toHaveBeenCalledTimes(2);
    const checkpoint = JSON.parse(String(fetcher.mock.calls[0][1].body));
    expect(checkpoint.action).toBe("confirm_cause");
    const [url, init] = fetcher.mock.calls[1];
    expect(url).toBe("/api/v2/admin/ai-page/" + TAKE + "/intervention-proposal");
    expect(init).toMatchObject({ method: "POST", cache: "no-store" });
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer test-session");
    expect(JSON.parse(String(init.body))).toEqual({
      moment_id: "t4-3", rules_version: "vv-picker-1", fragment_id: checkpoint.current,
    });
    expect(container.querySelector("textarea")?.value).toBe("Pause before Friday.");
    expect(container.textContent).not.toContain("Writer cards");
    expect(page.saved).toHaveLength(0);
    const select = container.querySelector("select")!;
    const switchTo = (kind: string) => act(() => {
      select.value = kind;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    writeNote("Pause after Thursday.");
    switchTo("rephrase");
    expect(container.querySelector("textarea")?.value).toBe("We finish on Friday.");
    writeNote("We finish Friday.");
    switchTo("coaching");
    expect(container.querySelector("textarea")?.value).toBe("Pause after Thursday.");
    switchTo("rephrase");
    await press("Use rephrase");
    expect(page.saved[0].fragments).toMatchObject([{
      id: checkpoint.current, cause: "searching", kind: "rephrase",
      draft: "We finish on Friday.", comment: "We finish Friday.",
    }]);
  });

  it("resumes a confirmed fragment without relabeling, retries a failure and allows a manual note for no proposal", async () => {
    const page = client();
    const recording = await page.open(TAKE);
    const part = { id: "f2", start_ms: 42000, end_ms: 44000, cause: "searching", comment: "" };
    page.open = async () => ({ ...recording, moments: [{ ...MOMENTS[TAKE][2],
      checkpoint: { current: part.id, single: false, choices: {}, fragments: [part] } }] });
    page.confirmCause = vi.fn(page.confirmCause);
    page.propose = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(null);
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    expect(container.querySelector("textarea")).toBeNull();
    expect(container.querySelector('[role="alert"]')).toBeTruthy();
    expect(page.saved).toHaveLength(0);
    await press("Confirm label");
    expect(page.confirmCause).not.toHaveBeenCalled();
    expect(page.propose).toHaveBeenCalledTimes(2);
    expect(page.propose).toHaveBeenCalledWith(TAKE, "t4-3", "vv-picker-1", expect.objectContaining(part));
    expect(container.querySelector("textarea")?.value).toBe("");
    writeNote("Start with Friday.");
    await press("Use coaching");
    expect(page.saved[0].fragments).toMatchObject([{ id: part.id, draft: "", comment: "Start with Friday." }]);
  });

  it.each([409, 200])("refreshes after a stale checkpoint or mismatched bounds (%s)", async status => {
    const page = client();
    page.open = vi.fn(page.open);
    page.propose = liveClient.propose;
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => Response.json({
      proposal: { proposal_id: "p2", fragment_id: JSON.parse(String(init.body)).fragment_id,
        start_ms: 41001, end_ms: 55000, kind: "coaching", text: "Wrong.", cards: { coaching: "Wrong." } },
    }, { status })));
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Confirm fragment");
    await press("hard word");
    expect(page.open).toHaveBeenCalledTimes(2);
    expect(container.querySelector("textarea")).toBeNull();
    expect(container.textContent).toContain("0:41–0:55");
    expect(page.saved).toHaveLength(0);
  });

  it("lets a reviewer skip an excluded overlap without requesting automatic coaching", async () => {
    const page = client();
    page.confirmCause = async (_id, _moment, state) => ({ ...state, can_propose: false });
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Confirm fragment");
    await press("hard word");
    expect(page.propose).not.toHaveBeenCalled();
    expect(container.querySelector("textarea")?.value).toBe("");
    await press("Skip");
    expect(page.saved[0].fragments).toMatchObject([{ kind: "skip", comment: "" }]);
    expect(page.saved[0].fragments![0].intervention_id).toBeUndefined();
  });

  it("automatically groups matching interventions after each fragment is reviewed", async () => {
    const page = client();
    page.propose = vi.fn<AiPageClient["propose"]>(async (_take, _moment, _rules, part) => {
      const kind = part.start_ms === 45000 ? "rephrase" : "coaching";
      const text = kind === "rephrase" ? "Then we'll check what needs to work together."
        : part.start_ms === 41000 ? "Pause after Monday." : "Pause after Friday.";
      return { proposal_id: "proposal:" + part.id, fragment_id: part.id, start_ms: part.start_ms,
        end_ms: part.end_ms, kind, text, cards: { [kind]: text } };
    });
    const ranges = [41000, 45000, 50000].map((start_ms, i) => ({
      id: "p" + i, start_ms, end_ms: start_ms + 1800,
    }));
    const lines = ["On Monday, we start.", "Then we'll check the compatibility requirements.", "On Friday, we finish."];
    page.listen = vi.fn(async () => ({
      answer: "yes" as const, ranges, words: ranges.map((r, i) => ({ ...r, text: lines[i] })),
    }));
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    expect(page.listen).not.toHaveBeenCalled();
    expect(container.textContent).not.toContain("On Monday");
    await press("Yes");
    expect(page.listen).toHaveBeenCalledOnce();
    for (const line of lines) {
      expect(container.textContent).toContain(line);
      await press("Accept");
    }
    await press("All marked");
    await press("breath/pause");
    await press("Confirm label");
    expect(container.querySelector("textarea")?.value).toBe("Pause after Monday.");
    writeNote("Pause after the day.");
    await press("Use coaching");
    await press("hard word");
    expect(container.querySelector("textarea")?.value).toBe("Then we'll check what needs to work together.");
    await press("Use rephrase");
    await press("breath/pause");
    await press("Confirm label");
    expect(page.saved).toHaveLength(0);
    expect(container.textContent).not.toMatch(/Share coaching|Use for both|Create separate/);
    expect(container.querySelector("textarea")?.value).toBe("Pause after Friday.");
    writeNote("  Pause after the day.  ");
    await press("Use coaching");
    expect(page.saved).toHaveLength(1);
    const parts = page.saved[0].fragments!;
    expect(parts).toHaveLength(3);
    expect(page.propose).toHaveBeenCalledTimes(3);
    expect(parts[0].draft).toBe("Pause after Monday.");
    expect(parts[2].draft).toBe("Pause after Friday.");
    expect(parts[0].intervention_id).toBeTruthy();
    expect(parts[2].intervention_id).toBe(parts[0].intervention_id);
    expect(parts[1].intervention_id).not.toBe(parts[0].intervention_id);
    expect(page.saved[0].review?.complete).toBe(true);
    expect(container.textContent).toContain("Trembling?");
    expect(container.textContent).not.toMatch(/Speaker preview|Moment complete|Next moment/);
    await press("Back");
    await press("0:41–0:55");
    expect(container.textContent).toContain("Shared with fragment 1");
    await press("Back");
    expect(container.textContent).toContain("3 fragments");
  });

  it("splits only the edited fragment and regroups it when the final wording matches again", async () => {
    const page = client();
    page.rows.splice(1);
    const fragments = ["a", "b", "c"].map((id, i) => ({
      id, start_ms: 4100 + i * 2000, end_ms: 5000 + i * 2000,
      cause: "breath_and_pause", kind: "coaching" as const, draft: "Draft " + id,
      comment: "Pause here.", intervention_id: "shared",
    }));
    page.open = async () => ({
      id: TAKE, playback: { url: null, duration_ms: 134000 },
      moments: [{ ...MOMENTS[TAKE][0], fragments }],
    });
    await show(page);
    await press("Take 4");
    async function editFirst(text: string) {
      await press("0:04–0:11");
      const first = container.querySelector<HTMLButtonElement>('[aria-label="Play fragment 1"]')!;
      await act(async () => first.click());
      await press("Edit fragment");
      await press("Confirm fragment");
      await press("Confirm label");
      writeNote(text);
      await press("Use coaching");
    }
    await editFirst("Pause after Monday.");
    const changed = page.saved[0].fragments!;
    expect(changed[0].intervention_id).not.toBe("shared");
    expect(changed.slice(1)).toEqual(fragments.slice(1));
    await editFirst(" Pause here. ");
    const restored = page.saved[1].fragments!;
    expect(restored).toEqual(fragments);
    expect(changed[0].comment).toBe("Pause after Monday.");
  });

  it("confirming a label keeps one answer and opens the next moment", async () => {
    const page = client();
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Confirm fragment");
    expect(page.saved).toHaveLength(0);
    await finishFragment();
    expect(page.saved).toHaveLength(1);
    expect(page.saved[0]).toMatchObject({
      recordingId: TAKE, momentId: "t4-3", trembling: "yes",
      fragments: [{ start_ms: 41000, end_ms: 55000, cause: "searching", comment: "Land on Friday." }],
    });
    expect(JSON.stringify(page.saved[0])).not.toMatch(/score|suggestion|measure|pattern/);
    expect(container.textContent).toContain("Trembling?");
    expect(container.textContent).not.toContain("Take 4");
    await press("No");
    expect(page.saved[1].momentId).toBe("t4-4");
  });

  it("keeps a second fragment through Back and a failed save, and reopens it from the audio row", async () => {
    const page = client();
    page.rows.splice(1);
    const [moment] = MOMENTS[TAKE];
    page.open = async () => ({
      id: TAKE, playback: { url: null, duration_ms: 134000 },
      moments: [{ ...moment, fragments: [
        { id: "first", start_ms: 4000, end_ms: 5100, cause: "breath_and_pause", comment: "Pause here." },
      ] }],
    });
    const save = page.save;
    page.save = vi.fn().mockRejectedValueOnce(new Error("offline")).mockImplementation(save);
    await show(page);
    await press("Take 4");
    await press("0:04–0:11");
    await press("Add fragment");
    await press("Confirm fragment");
    expect(container.querySelector('[aria-label="Fragment added"]')).toBeTruthy();
    expect(page.save).not.toHaveBeenCalled();
    await press("hard word");
    expect(container.querySelector('[aria-label="Fragment added"]')).toBeNull();
    writeNote("Slow down here.");
    await press("Back");
    await press("Back");
    await press("Back");
    await press("Resume fragment");
    await press("Confirm fragment");
    await press("hard word");
    expect(container.querySelector("textarea")?.value).toBe("Slow down here.");
    await press("Use coaching");
    expect(container.querySelector('[role="alert"]')).toBeTruthy();
    await press("Use coaching");
    expect(page.saved[0].fragments).toMatchObject([
      { id: "first", comment: "Pause here." },
      { start_ms: 5100, end_ms: 11000, cause: "hard_word", comment: "Slow down here." },
    ]);
    expect(container.textContent).toContain("1 of 1");
    await press("0:04–0:11");
    expect(container.textContent).toContain("Pause here.");
    expect(container.textContent).toContain("Slow down here.");
    expect(container.textContent).not.toMatch(/Speaker preview|Next moment/);
    await press("Back");
    expect(container.textContent).toContain("1 of 1");
  });

  it("opens the next recording after the last moment", async () => {
    const page = client();
    await show(page);
    await press("Take 4");
    await press("1:40–1:52");
    await press("Yes");
    await press("Confirm fragment");
    await finishFragment();
    expect(container.textContent).toContain("Trembling?");
    await press("No");
    expect(page.saved[1]).toMatchObject({ recordingId: BOARD, momentId: "u1-1" });
  });

  it("does not turn a skipped suggestion into a rejection", async () => {
    const page = client();
    page.listen = async () => ({
      answer: "yes", words: [],
      ranges: [41000, 45000, 49000].map((start_ms, i) => ({ id: "p"+i, start_ms, end_ms: start_ms+900 })),
    });
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Yes");
    await press("Leave out");
    await press("Back");
    await press("Leave out");
    await press("Reject");
    await press("Leave out");
    await press("Skip");
    await press("Accept");
    await press("All marked");
    await press("Can’t tell");
    expect(page.propose).not.toHaveBeenCalled();
    expect(page.saved[0].review?.choices).toMatchObject({ p0: "reject", p1: "skip" });
    expect(page.saved[0].fragments).toHaveLength(1);
    expect(page.saved[0].fragments?.[0].start_ms).toBe(49000);
  });

  it("saves Skip separately from No and advances only on success", async () => {
    const page = client();
    const listen = vi.spyOn(page, "listen");
    const save = vi.spyOn(page, "save").mockRejectedValueOnce(new Error("offline"));
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Skip");
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    expect(page.saved).toHaveLength(0);
    await press("Skip");
    expect(listen).not.toHaveBeenCalled();
    expect(save).toHaveBeenLastCalledWith({ recordingId: TAKE, momentId: "t4-3", trembling: "skip" });
    await press("Back");
    expect(container.textContent).toContain("0:41–0:55Skip");
    expect(container.textContent).toContain("3 of 5");
  });

  it("reopens a skipped moment and replaces it with No", async () => {
    const page = client();
    const saved = await page.open(TAKE);
    const fragments = [{ id: "old", start_ms: 41000, end_ms: 42200, cause: "searching", comment: "Wait." }];
    page.open = async () => ({ ...saved, moments: saved.moments.map(row => row.id !== "t4-3" ? row : {
      ...row, trembling: "skip" as const, fragments, checkpoint: { current: "old", single: true, fragments, choices: {} },
    }) });
    await show(page);
    await press("Take 4");
    expect(container.textContent).toContain("0:41–0:55Skip");
    await press("0:41–0:55");
    expect(container.textContent).not.toMatch(/Wait\.|Intervention/);
    await press("Back");
    expect(page.saved).toHaveLength(0);
    await press("0:41–0:55");
    await press("No");
    expect(page.saved).toMatchObject([{ momentId: "t4-3", trembling: "no", replacesSkip: true }]);
    await press("Back");
    expect(container.textContent).toContain("0:41–0:55No");
    expect(container.textContent).toContain("3 of 5");
  });

  it("excludes every fragment together and requires a fresh Yes to restore coaching", async () => {
    const page = client();
    const saved = await page.open(TAKE);
    const fragments = [41000, 43000].map(start_ms => ({
      id: String(start_ms), start_ms, end_ms: start_ms + 900, cause: "searching", comment: "Old note",
    }));
    page.open = async () => ({ ...saved, moments: saved.moments.map(row => row.id !== "t4-3" ? row : {
      ...row, trembling: "yes" as const, fragments,
    }) });
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("Trembling?");
    await press("Skip");
    await press("Back");
    expect(container.textContent).toContain("0:41–0:55Skip");
    await press("0:41–0:55");
    await press("Yes");
    expect(container.textContent).not.toContain("Old note");
    expect(page.saved).toHaveLength(1);
    await press("Confirm fragment");
    await finishFragment();
    expect(page.propose).not.toHaveBeenCalled();
    expect(page.saved[1]).toMatchObject({ trembling: "yes", replacesSkip: true });
    expect(page.saved[1].fragments).toHaveLength(1);
  });

  it("No advances and Back leaves the next moment unlabeled", async () => {
    const page = client();
    page.listen = vi.fn(async () => ({
      answer: "no" as const, ranges: [{ id: "p1", start_ms: 42000, end_ms: 44000 }], words: [],
    }));
    await show(page);
    await press("Take 4");
    await press("0:41–0:55");
    await press("No");
    expect(page.saved).toMatchObject([{ recordingId: TAKE, momentId: "t4-3", trembling: "no" }]);
    expect(container.textContent).toContain("Trembling?");
    expect(container.textContent).not.toMatch(/Keep No|Check suggestions/);
    await press("Back");
    expect(page.saved).toHaveLength(1);
    expect(page.listen).toHaveBeenCalledOnce();
    expect(container.textContent).toContain("3 of 5");
    await press("1:40–1:52");
    await press("No");
    expect(page.saved[1].momentId).toBe("t4-5");
  });
});
