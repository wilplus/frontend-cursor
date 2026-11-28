// @vitest-environment jsdom
/*
STORY    As the founder, I want to train the moment picker and the
         intervention picker one question at a time, so that the only thing
         I do is say which clip needs feedback and what it should get.
OUTCOME
  O1  Screen 1 shows up to three clips of one recording and asks "Which one
      needs feedback?"; picking one opens Screen 2, "What should it get?".
  O2  A tool saves the clip as needing feedback with that tool, then the
      next three clips come; "None needs it" saves every clip of the three
      as needing nothing.
  O3  Your past answers lists what was saved, and Undo removes it.
  O4  More than one fix can be picked; Sniper keeps its pace and pause
      places, Rephrase keeps the better words next to the app's suggestion
      (backend N705).
  O5  AI Audio: the founder records the line the right way, hears it back
      in their own voice copy, and Keep saves the words they said (N706).
  O6  Act it: the founder names a mistake in the tense state, records the
      error, then the same line the right way; both are written out, the
      error is labelled under their name, and the pair's vocal and verbal
      cues show side by side (N708, N709).
  O7  On the corpus, a clip shows what it looks like; confirming the mistake
      saves that error name, and Your mistakes counts the pairs and the
      corpus labels (N710).
  O8  A recording the server marks failed leaves "Writing out your words…"
      and shows the failure. One still being written out is not declared
      failed after three minutes.
  O9  A longer acted recording, including one imported from a file, is cut
      into moments and the founder keeps one with "This one" (N711).
  O10 On a labelled corpus clip, Generate the right way shows the new line
      and plays the audio; In their voice is a separate click, and Approve
      keeps it (N712, N713).
  O11 A check that cannot get through leaves "Writing out your words…" and
      says it could not finish. Try again asks after the same recording,
      and the words show without loading every acted recording (N719).
PROVES   O1 -> "one question per screen"
         O2 -> "a tool saves the clip and its tool; None saves the three"
         O3 -> "past answers can be undone"
         O4 -> "several fixes, each shaped before it is kept"
         O5 -> "AI Audio is said the right way and heard back in your voice"
         O6 -> "an acted mistake and its right way are recorded as one measured pair"
         O7 -> "a corpus clip shows its mistake, and Your mistakes counts the pairs"
         O8 -> "a recording that is not written out shows the failure"
         O9 -> "an imported longer take keeps the chosen moment"
         O10 -> "generate the right way shows the line and plays it"
         O11 -> "a dropped check can be tried again, and one recording is enough"
WHY      Backend N704: the founder's whole Training panel. Backend N710:
         on the corpus the label is the mistake's name. A poll that never
         answers must not leave Act it on "Writing out your words…".
*/
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { bffFetch } from "@/lib/api/bffFetch";
import type { PatternExample } from "./speakingPatterns";

vi.mock("@/lib/api/bffFetch", () => ({ bffFetch: vi.fn() }));
vi.mock("@/services/api/trainings", () => ({
  fetchTrainings: async () => [{ topic: "Pitch", takes: [{ sessionId: "take-1", takeIndex: 1 }] }],
}));
const clip = (n: number) => ({ id: `m${n}`, transcript: `Words ${n}.`, audioRef: "/t.ogg", startOffsetMs: n * 1000, durationMs: 4000 });
vi.mock("@/services/api/sessionReadout", () => ({
  fetchSessionReadout: async () => ({ readout: { snippets: [1, 2, 3, 4, 5, 6].map(clip) } }),
}));
vi.mock("../../walk/WalkPlayer", () => ({ default: ({ seed }: { seed: string }) => <span data-player={seed} /> }));
vi.mock("@/hooks/useCorpusClip", () => ({
  useCorpusClip: () => ({
    clip: { src: "/c.ogg", startOffsetMs: 0, durationMs: 5000 },
    error: null,
    onMediaError: () => undefined,
  }),
}));
vi.mock("@/services/api/trainingCorpus", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/api/trainingCorpus")>();
  return {
    ...actual,
    fetchTrainingImportsPage: async () => ({
      imports: [{ sessionId: "corp-1", topic: "Talk", state: "done", setupComplete: true, archivedAt: null }],
      nextOffset: null,
    }),
    fetchConfidenceQueueResult: async () => ({
      ok: true,
      queue: { queue: [{ snippetId: "c1" }, { snippetId: "c2" }, { snippetId: "c3" }] },
    }),
  };
});

import TrainingPanel, { PastAnswers } from "./TrainingPanel";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
let rows: PatternExample[];
let calls: { method: string; url: string; json: Record<string, unknown> | undefined }[];

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  rows = [];
  calls = [];
  vi.mocked(bffFetch).mockImplementation(async (path, options) => {
    const url = String(path);
    const method = options?.method ?? "GET";
    const json = options?.json as Record<string, unknown> | undefined;
    calls.push({ method, url, json });
    const snippet = url.split("/").pop() ?? "";
    if (method === "POST") rows.push({ ...(json as object), id: `x${rows.length}`, source: "take", session_id: "take-1",
      snippet_id: snippet, intervention: null } as PatternExample);
    if (method === "DELETE") rows = rows.filter((row) => row.id !== json?.example_id);
    const body = url.endsWith("/rewrite") ? { words: "Words 2.", rewrite: "Better words." }
      : url.endsWith("/golden") ? { moment: { agree: 1, differ: 0, unknown: 0 }, intervention: { agree: 0, differ: 0, unknown: 0 }, corpus_labels: 0 }
      : method === "GET" ? { examples: rows, next_offset: null }
      : { examples: rows.filter((row) => row.snippet_id === snippet), cues: {} };
    return { kind: "response", ok: true, status: 200, body, headers: new Headers() };
  });
});

afterEach(() => { act(() => root.unmount()); host.remove(); vi.clearAllMocks(); });

async function settle() {
  for (let i = 0; i < 6; i += 1) await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
}
async function press(text: string, at = 0) {
  const button = [...host.querySelectorAll("button")].filter((b) => b.textContent?.trim() === text)[at];
  if (!button) throw Error("No button " + text);
  await act(async () => button.click());
  await settle();
}
async function stopBar() {
  const button = host.querySelector<HTMLButtonElement>("[data-recording-bar] [data-chat-mic]");
  if (!button) throw Error("No recording bar");
  await act(async () => button.click());
  await settle();
}
const shown = () => [...host.querySelectorAll("[data-train-clip]")].map((n) => n.getAttribute("data-train-clip"));

it("one question per screen", async () => {
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  expect(host.textContent).toContain("Which one needs feedback?");
  expect(shown()).toEqual(["m1", "m2", "m3"]);
  await press("This one", 1);
  expect(host.textContent).toContain("What should it get?");
  expect(host.textContent).not.toContain("Which one needs feedback?");
  expect(shown()).toEqual(["m2"]);
});

it("a tool saves the clip and its tool; None saves the three", async () => {
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("This one", 1);
  await press("Sniper");
  await press("Continue");
  expect(host.querySelector("[data-shape='sniper']")).not.toBeNull();
  await act(async () => host.querySelector<HTMLButtonElement>("[data-pause-after='0']")!.click());
  await press("Keep");
  const saved = calls.filter((c) => c.method !== "GET");
  expect(saved[0]).toMatchObject({ method: "POST", json: { kind: "error", start_ms: 0, end_ms: 4000 } });
  expect(saved[0].url).toContain("/take/take-1/m2");
  expect(saved[1]).toMatchObject({ method: "PUT", json: { intervention: { tool: "sniper", status: "approved", marks: { speed: 1, pauses: [0] } } } });
  expect(shown()).toEqual(["m4", "m5", "m6"]);
  await press("None needs it");
  expect(rows.filter((row) => row.kind === "control").map((row) => row.snippet_id)).toEqual(["m4", "m5", "m6"]);
  expect(host.textContent).toContain("Every clip of your Takes has an answer.");
});

it("past answers can be undone", async () => {
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("This one", 0);
  await press("Nothing");
  await press("Continue");
  expect(calls.some((c) => c.method === "PUT")).toBe(false);
  await press("Your past answers");
  expect(host.textContent).toContain("Needs feedback · Nothing");
  await press("Undo");
  expect(rows).toEqual([]);
  expect(host.querySelector("[data-past-row]")).toBeNull();
});

it("several fixes, each shaped before it is kept", async () => {
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("This one", 1);
  await press("Coach video");
  await press("Rephrase");
  await press("Continue");
  const puts = () => calls.filter((c) => c.method === "PUT").map((c) => c.json?.intervention as Record<string, unknown>);
  expect(puts().map((i) => i.tool)).toEqual(["coach_video"]);
  expect(host.querySelector("[data-shape='rewrite']")).not.toBeNull();
  expect(host.querySelector<HTMLTextAreaElement>("textarea")?.value).toBe("Better words.");
  await press("Accept");
  expect(puts()[1]).toMatchObject({ tool: "rewrite", text: "Better words.", suggested: "Better words." });
  expect(shown()).toEqual(["m4", "m5", "m6"]);
});

it("AI Audio is said the right way and heard back in your voice", async () => {
  const stop = vi.fn();
  class FakeRecorder {
    state = "inactive"; mimeType = "audio/webm";
    ondataavailable: ((e: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start() { this.state = "recording"; }
    stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["a"], { type: "audio/webm" }) }); this.onstop?.(); }
  }
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  Object.defineProperty(navigator, "mediaDevices", { configurable: true,
    value: { getUserMedia: async () => ({ getTracks: () => [{ stop }] }) } });
  const voiced: { blob: Blob | null } = { blob: null };
  vi.stubGlobal("URL", Object.assign(URL, {
    createObjectURL: (blob: Blob) => { voiced.blob = blob; return "blob:voice"; },
    revokeObjectURL: () => undefined,
  }));
  const mp3 = new Uint8Array([0xff, 0xfb, 0x90, 0x00]);
  const revoice = vi.fn(async () => new Response(mp3, { status: 200, headers: { "content-type": "audio/mpeg" } }));
  vi.stubGlobal("fetch", revoice);
  const listen = vi.mocked(bffFetch).getMockImplementation()!;
  const heard = { kind: "response", ok: true, status: 200, body: { text: "We start in March.", cues: { wpm: 128 } } };
  vi.mocked(bffFetch).mockImplementation(async (path, options) =>
    String(path).endsWith("/coach") ? heard as unknown as Awaited<ReturnType<typeof bffFetch>> : listen(path, options));
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("This one", 0);
  await press("AI Audio");
  await press("Continue");
  expect(host.querySelector("[data-shape='ai_audio']")).not.toBeNull();
  await press("Record it the right way");
  await press("Stop");
  expect(revoice).toHaveBeenCalledTimes(1);
  expect(voiced.blob?.size).toBe(mp3.byteLength);
  expect(voiced.blob?.type).toBe("audio/mpeg");
  expect(host.querySelector("[data-ai-voice]")?.getAttribute("src")).toBe("blob:voice");
  expect(host.querySelector("[data-train-empty]")).toBeNull();
  await press("Keep");
  const put = calls.find((c) => c.method === "PUT")?.json?.intervention as Record<string, unknown>;
  expect(put).toMatchObject({ tool: "ai_audio", text: "We start in March.", values: { wpm: 128 } });
  vi.unstubAllGlobals();
});

it("an acted mistake and its right way are recorded as one measured pair", async () => {
  class FakeRecorder {
    state = "inactive"; mimeType = "audio/webm";
    ondataavailable: ((e: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start() { this.state = "recording"; }
    stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["a"], { type: "audio/webm" }) }); this.onstop?.(); }
  }
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  Object.defineProperty(navigator, "mediaDevices", { configurable: true,
    value: { getUserMedia: async () => ({ getTracks: () => [{ stop: () => undefined }] }) } });
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:take", revokeObjectURL: () => undefined }));
  const sent: FormData[] = [];
  const suite = (pace: number) => ({ version: "vv-1", vocal: { speech_rate_wpm: pace }, verbal: { hedges: 0 } });
  const error = { session_id: "acted-1", state: "tense", pattern: "Rushing", status: "ready", role: "error",
    clips: [{ snippet_id: "a1", words: "We start in March.", duration_ms: 3000, start_offset_ms: 0, src: "https://a", vv: suite(190) }] };
  const right = { session_id: "acted-2", state: "tense", pattern: "Rushing", status: "ready", role: "correct", pair_of: "acted-1",
    clips: [{ snippet_id: "b1", words: "We start in March.", duration_ms: 4000, start_offset_ms: 0, src: "https://b", vv: suite(120) }] };
  const base = vi.mocked(bffFetch).getMockImplementation()!;
  vi.mocked(bffFetch).mockImplementation(async (path, options) => {
    const url = String(path);
    if (/\/acted\/acted-/.test(url)) {
      const id = url.split("/").pop();
      return { kind: "response", ok: true, status: 200, headers: new Headers(),
        body: id === "acted-2" ? right : error };
    }
    if (url.endsWith("/acted")) {
      if (options?.method === "POST") {
        sent.push(options.body as FormData);
        return { kind: "response", ok: true, status: 202, body: { session_id: sent.length === 1 ? "acted-1" : "acted-2" }, headers: new Headers() };
      }
      return { kind: "response", ok: true, status: 200, headers: new Headers(),
        body: { recordings: [right, error].slice(2 - sent.length), names: ["Flat voice"] } };
    }
    return base(path, options);
  });
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("Act it");
  expect(host.textContent).toContain("Tense (high arousal, negative)");
  const own = host.querySelector<HTMLInputElement>("input[aria-label='Your own name']")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(own, "Rushing");
    own.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await press("Continue");
  await press("Record the mistake");
  const bar = host.querySelector("[data-recording-bar]");
  expect(bar?.textContent).toContain("Listening");
  expect(bar?.textContent).toMatch(/\d:\d\d/);
  await stopBar();
  await press("Keep");
  await settle();
  expect(sent[0].get("pattern")).toBe("Rushing");
  expect(host.textContent).toContain("Record it the right way");
  const labelled = calls.find((c) => c.method === "POST" && c.url.includes("/corpus/acted-1/a1"));
  expect(labelled?.json).toMatchObject({ kind: "error", pattern: "Rushing", start_ms: 0, end_ms: 3000 });
  await press("Record it the right way");
  expect(host.querySelector("[data-recording-bar]")).not.toBeNull();
  await stopBar();
  await press("Keep");
  await settle();
  expect(sent[1].get("role")).toBe("correct");
  expect(sent[1].get("pair_of")).toBe("acted-1");
  const vocal = host.querySelector("[data-vv='vocal']")!;
  expect(vocal.textContent).toContain("speech rate wpm");
  expect(vocal.textContent).toContain("190");
  expect(vocal.textContent).toContain("120");
  expect(host.querySelector("[data-vv='verbal']")).not.toBeNull();
  await press("Continue");
  expect(host.textContent).toContain("Saved.");
  vi.unstubAllGlobals();
});

it("a corpus clip shows its mistake, and Your mistakes counts the pairs", async () => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const suggestion = {
    rules: "vv-picker-0", errors: { Rushing: 1 }, baseline: true,
    suggestions: { c1: { pattern: "Rushing", score: 0.82, cues: ["articulation_rate_wpm", "pause_share"] } },
  };
  const acted = {
    recordings: [
      { session_id: "err-1", pattern: "Rushing", role: "error", pair_of: null, status: "ready" },
      { session_id: "ok-1", pattern: "Rushing", role: "correct", pair_of: "err-1", status: "ready" },
    ],
    names: ["Rushing"],
  };
  const base = vi.mocked(bffFetch).getMockImplementation()!;
  vi.mocked(bffFetch).mockImplementation(async (path, options) => {
    const url = String(path);
    if (url.includes("cached=1")) {
      return { kind: "response", ok: true, status: 200, headers: new Headers(),
        body: { rules: "vv-picker-0", errors: {}, baseline: false, suggestions: {}, cached: false } };
    }
    if (url.includes("/suggestions")) {
      await gate;
      return { kind: "response", ok: true, status: 200, body: { ...suggestion, cached: true }, headers: new Headers() };
    }
    if (url.endsWith("/acted")) {
      return { kind: "response", ok: true, status: 200, body: acted, headers: new Headers() };
    }
    return base(path, options);
  });
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("Corpus");
  expect(host.textContent).toContain("Measure");
  expect(host.textContent).not.toContain("Measuring\u2026");
  await press("Measure");
  expect(host.textContent).toContain("Measuring\u2026");
  await act(async () => { release(); });
  await settle();
  expect(host.textContent).toContain("Looks like: Rushing · articulation rate wpm, pause share");
  expect(host.textContent).not.toContain("Measuring\u2026");
  await press("This one", 0);
  expect(host.textContent).toContain("Which mistake?");
  expect(host.textContent).not.toContain("What should it get?");
  expect(host.querySelector("[data-mistake-name='Rushing']")?.getAttribute("aria-pressed")).toBe("true");
  await press("Continue");
  const saved = calls.filter((c) => c.method === "POST");
  expect(saved.at(-1)?.url).toContain("/corpus/corp-1/c1");
  expect(saved.at(-1)?.json).toMatchObject({ kind: "error", pattern: "Rushing", start_ms: 0, end_ms: 5000, note: "corpus" });
  expect(calls.some((c) => c.method === "PUT")).toBe(false);
  await press("Your mistakes");
  expect(host.textContent).toContain("Rushing · 1 pairs · 1 corpus labels");
  expect(host.textContent).toContain("20 pairs");
});

it("a recording that is not written out shows the failure", async () => {
  class FakeRecorder {
    state = "inactive"; mimeType = "audio/webm";
    ondataavailable: ((e: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start() { this.state = "recording"; }
    stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["a"], { type: "audio/webm" }) }); this.onstop?.(); }
  }
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  Object.defineProperty(navigator, "mediaDevices", { configurable: true,
    value: { getUserMedia: async () => ({ getTracks: () => [{ stop: () => undefined }] }) } });
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:stuck", revokeObjectURL: () => undefined }));
  const waits: Array<() => Promise<void>> = [];
  const realTimeout = global.setTimeout.bind(global);
  vi.spyOn(global, "setTimeout").mockImplementation(((fn: TimerHandler, ms?: number) => {
    if (ms === 3000) { waits.push(fn as () => Promise<void>); return 0 as unknown as ReturnType<typeof setTimeout>; }
    return realTimeout(fn as () => void, ms);
  }) as unknown as typeof setTimeout);
  let sent = false;
  let failed = false;
  const polls: number[] = [];
  const base = vi.mocked(bffFetch).getMockImplementation()!;
  vi.mocked(bffFetch).mockImplementation(async (path, options) => {
    const url = String(path);
    if (url.includes("/acted/acted-1")) {
      if (sent) polls.push(options?.timeoutMs ?? 0);
      return { kind: "response", ok: true, status: 200, headers: new Headers(),
        body: { session_id: "acted-1", status: failed ? "failed" : "processing", pattern: "Rushing", role: "error", clips: [] } };
    }
    if (url.endsWith("/acted")) {
      if (options?.method === "POST") {
        sent = true;
        return { kind: "response", ok: true, status: 202, body: { session_id: "acted-1" }, headers: new Headers() };
      }
      const body = sent
        ? { recordings: [{ session_id: "acted-1", status: failed ? "failed" : "processing", pattern: "Rushing", role: "error", clips: [] }], names: ["Rushing"] }
        : { recordings: [], names: [] };
      return { kind: "response", ok: true, status: 200, body, headers: new Headers() };
    }
    return base(path, options);
  });
  try {
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("Act it");
  const own = host.querySelector<HTMLInputElement>("input[aria-label='Your own name']")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(own, "Rushing");
    own.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await press("Continue");
  await press("Record the mistake");
  await stopBar();
  await press("Keep");
  expect(host.textContent).toContain("Writing out your words…");
  for (let i = 0; i < 70 && waits.length; i += 1) {
    const next = waits.shift()!;
    await act(async () => { await next(); });
  }
  expect(polls.length).toBeGreaterThan(60);
  expect(polls.every((ms) => ms === 15_000)).toBe(true);
  expect(host.textContent).toContain("Writing out your words…");
  failed = true;
  const next = waits.shift();
  if (next) await act(async () => { await next(); });
  expect(host.textContent).toContain("Couldn’t write out that recording. Record it again.");
  expect(host.textContent).not.toContain("Writing out your words…");
  } finally {
    vi.unstubAllGlobals();
    vi.mocked(global.setTimeout).mockRestore();
  }
});

it("a dropped check can be tried again, and one recording is enough", async () => {
  class FakeRecorder {
    state = "inactive"; mimeType = "audio/webm";
    ondataavailable: ((e: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start() { this.state = "recording"; }
    stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["a"], { type: "audio/webm" }) }); this.onstop?.(); }
  }
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  Object.defineProperty(navigator, "mediaDevices", { configurable: true,
    value: { getUserMedia: async () => ({ getTracks: () => [{ stop: () => undefined }] }) } });
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:drop", revokeObjectURL: () => undefined }));
  const waits: Array<() => Promise<void>> = [];
  const realTimeout = global.setTimeout.bind(global);
  vi.spyOn(global, "setTimeout").mockImplementation(((fn: TimerHandler, ms?: number) => {
    if (ms === 3000) { waits.push(fn as () => Promise<void>); return 0 as unknown as ReturnType<typeof setTimeout>; }
    return realTimeout(fn as () => void, ms);
  }) as unknown as typeof setTimeout);
  let sent = false;
  let ready = false;
  const asked: string[] = [];
  const clip = { snippet_id: "a1", words: "We start in March.", duration_ms: 18000, start_offset_ms: 0, src: "https://a",
    vv: { version: "vv-1", vocal: { speech_rate_wpm: 140 }, verbal: { words: 4 } } };
  const base = vi.mocked(bffFetch).getMockImplementation()!;
  vi.mocked(bffFetch).mockImplementation(async (path, options) => {
    const url = String(path);
    if (url.includes("/acted/acted-1")) {
      asked.push(url);
      if (!ready) return { kind: "response", ok: false, status: 502, headers: new Headers(), body: null };
      return { kind: "response", ok: true, status: 200, headers: new Headers(),
        body: { session_id: "acted-1", status: "ready", pattern: "Rushing", role: "error", clips: [clip] } };
    }
    if (url.includes("/training-imports/")) throw new Error("the whole library must not be polled");
    if (url.endsWith("/acted") && options?.method !== "POST") {
      return { kind: "response", ok: true, status: 200, headers: new Headers(), body: { recordings: [], names: [] } };
    }
    if (url.endsWith("/acted") && options?.method === "POST") {
      sent = true;
      return { kind: "response", ok: true, status: 202, body: { session_id: "acted-1" }, headers: new Headers() };
    }
    return base(path, options);
  });
  try {
    await act(async () => root.render(<TrainingPanel />));
    await settle();
    await press("Act it");
    const own = host.querySelector<HTMLInputElement>("input[aria-label='Your own name']")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(own, "Rushing");
      own.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await press("Continue");
    await press("Record the mistake");
    await stopBar();
    await press("Keep");
    expect(sent).toBe(true);
    for (let i = 0; i < 6 && waits.length; i += 1) {
      const next = waits.shift()!;
      await act(async () => { await next(); });
    }
    expect(host.textContent).toContain("Couldn’t finish writing out that recording.");
    expect(host.textContent).not.toContain("Writing out your words…");
    expect(asked.length).toBeGreaterThanOrEqual(4);
    expect(asked.every((url) => url.includes("/acted/acted-1"))).toBe(true);
    ready = true;
    await press("Try again");
    await settle();
    expect(host.textContent).toContain("We start in March.");
    expect(host.textContent).toContain("Record it the right way");
  } finally {
    vi.unstubAllGlobals();
    vi.mocked(global.setTimeout).mockRestore();
  }
});

it("an imported longer take keeps the chosen moment", async () => {
  const clips = [
    { snippet_id: "a1", words: "We start.", duration_ms: 3000, start_offset_ms: 0, src: "https://a" },
    { snippet_id: "a2", words: "We rush.", duration_ms: 2800, start_offset_ms: 3000, src: "https://b" },
  ];
  let sent: FormData | null = null;
  const base = vi.mocked(bffFetch).getMockImplementation()!;
  vi.mocked(bffFetch).mockImplementation(async (path, options) => {
    const url = String(path);
    if (url.includes("/acted/acted-1")) {
      return { kind: "response", ok: true, status: 200, headers: new Headers(),
        body: { session_id: "acted-1", state: "tense", pattern: "Rushing", status: "ready", role: "error", clips } };
    }
    if (url.endsWith("/acted")) {
      if (options?.method === "POST") {
        sent = options.body as FormData;
        return { kind: "response", ok: true, status: 202, body: { session_id: "acted-1" }, headers: new Headers() };
      }
      const body = sent
        ? { recordings: [{ session_id: "acted-1", state: "tense", pattern: "Rushing", status: "ready", role: "error", clips }], names: ["Rushing"] }
        : { recordings: [], names: [] };
      return { kind: "response", ok: true, status: 200, body, headers: new Headers() };
    }
    if (url.endsWith("/choice")) {
      calls.push({ method: "POST", url, json: options?.json as Record<string, unknown> | undefined });
      return { kind: "response", ok: true, status: 200, body: options?.json, headers: new Headers() };
    }
    return base(path, options);
  });
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("Act it");
  const own = host.querySelector<HTMLInputElement>("input[aria-label='Your own name']")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(own, "Rushing");
    own.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await press("Continue");
  const input = host.querySelector<HTMLInputElement>("input[type=file]")!;
  const file = new File(["voice"], "mistake.webm", { type: "audio/webm" });
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  await act(async () => { input.dispatchEvent(new Event("change", { bubbles: true })); });
  await press("Keep");
  const uploaded = sent!.get("audio_file") as File;
  expect(uploaded.type).toBe("audio/webm");
  expect(uploaded.size).toBe(file.size);
  expect(sent!.get("pattern")).toBe("Rushing");
  await settle();
  expect(host.textContent).toContain("Your mistake, part 1");
  expect(host.textContent).toContain("Your mistake, part 2");
  await press("This one", 1);
  const choice = calls.find((call) => call.url.endsWith("/choice"));
  expect(choice?.json).toMatchObject({ session_id: "acted-1", snippet_id: "a2" });
  const labelled = calls.filter((call) => call.method === "POST" && call.url.includes("/corpus/"));
  expect(labelled.map((call) => call.url)).toEqual([expect.stringContaining("/corpus/acted-1/a2")]);
  expect(host.textContent).toContain("Record it the right way");
});

it("generate the right way shows the line and plays it", async () => {
  vi.mocked(bffFetch).mockImplementation(async (path) => {
    if (String(path).endsWith("/right-way")) {
      return { kind: "response", ok: true, status: 200, headers: new Headers(),
        body: { line: "We start in March.", audio: "QQ==", generated: true, line_changed: true } };
    }
    return { kind: "response", ok: true, status: 200, body: { examples: [], next_offset: null }, headers: new Headers() };
  });
  const row = { id: "e1", source: "corpus" as const, session_id: "s", snippet_id: "c", kind: "error" as const,
    pattern: "Rushing", start_ms: 0, end_ms: 1000, note: "corpus", intervention: null };
  await act(async () => root.render(<PastAnswers source="corpus" labels={[row]} onBack={() => undefined} onUndone={() => undefined} />));
  await settle();
  expect(host.textContent).toContain("Generate the right way");
  await press("Generate the right way");
  expect(host.textContent).toContain("We start in March.");
  expect(host.querySelector("[data-right-audio]")?.getAttribute("src")).toBe("data:audio/wav;base64,QQ==");
  expect(host.textContent).toContain("In their voice");
  vi.mocked(bffFetch).mockImplementation(async (path) => {
    if (String(path).endsWith("/in-their-voice")) {
      return { kind: "response", ok: true, status: 200, headers: new Headers(),
        body: { line: "We start in March.", voice: "Qg==", generated: true } };
    }
    return { kind: "response", ok: true, status: 200, body: {}, headers: new Headers() };
  });
  await press("In their voice");
  expect(host.querySelector("[data-their-voice]")?.getAttribute("src")).toBe("data:audio/mpeg;base64,Qg==");
  expect(host.textContent).toContain("Approve");
  vi.mocked(bffFetch).mockImplementation(async (path, init) => {
    const sent = init as { json?: { decision?: string } } | undefined;
    if (String(path).endsWith("/intervention") && sent?.json?.decision === "approve") {
      return { kind: "response", ok: true, status: 200, headers: new Headers(), body: { status: "approved" } };
    }
    return { kind: "response", ok: true, status: 200, body: {}, headers: new Headers() };
  });
  await press("Approve");
  expect(host.querySelector("[data-review]")?.getAttribute("data-review")).toBe("approved");
  vi.mocked(bffFetch).mockImplementation(async () => ({
    kind: "response", ok: false, status: 401, headers: new Headers(),
    body: { code: "missing_permissions", provider_status: 401, provider_code: "missing_permissions",
      error: "The API key is missing the permission speech_to_speech.", voice: null, generated: null },
  }));
  await press("In their voice");
  expect(host.textContent).toContain("The API key is missing the permission speech_to_speech.");
  expect(host.querySelector("[data-their-voice]")).toBeNull();
});
