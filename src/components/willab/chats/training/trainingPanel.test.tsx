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
  O6  Waiting room replaces Act it and the Corpus tab. A moment shows its
      name, Act it, its length, and whether the VV suite is off or active (N722).
  O7  The library plays the exact accepted After, and the linked human correction
      has its own player. Measure appears only before VV is available (N723).
  O8  On a labelled clip, Generate the right way shows the new line and
      plays the audio; In their voice is a separate click, and Approve
      keeps it (N712, N713).
  O11 The shared chat mic shows recording start, elapsed time and a finished
      draft before the moment is saved. A check that cannot get through leaves "Writing out your words…" and
      says it could not finish. Try again asks after the same recording,
      and the words show without loading every acted recording (N719).
      The new moment appears in its Waiting room filter, then shows its VV suite.
PROVES   O1 -> "one question per screen"
         O2 -> "a tool saves the clip and its tool; None saves the three"
         O3 -> "past answers can be undone"
         O4 -> "several fixes, each shaped before it is kept"
         O5 -> "AI Audio is said the right way and heard back in your voice"
         O6 -> "the waiting room lists a moment and opens its before and after"
         O7 -> "the waiting room lists a moment and opens its before and after"
         O8 -> "generate the right way shows the line and plays it"
         O11 -> "a dropped check can be tried again, and one recording is enough"
WHY      Backend N704: the founder's whole Training panel. Backend N722:
         the Corpus tab is gone. Waiting room and Library take its place,
         and Act it's place. Backend N719: a dropped check says so, and
         Try again asks after the same recording.
*/
import ReviewDemonstration from "./ReviewDemonstration";
import FeedforwardExperiment from "./FeedforwardExperiment";
import { NO_EXERCISE } from "./InterventionExercise";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { bffFetch } from "@/lib/api/bffFetch";
import { startPaceMic } from "@/lib/willab/pace/paceMic";
import { InstantMeter } from "@/lib/willab/pace/paceSignal";
import AiWorkbench from "@/components/admin/ai/AiWorkbench";
import type { PatternExample } from "./speakingPatterns";

vi.mock("@/lib/api/bffFetch", () => ({ bffFetch: vi.fn() }));
vi.mock("@/lib/willab/pace/paceMic", () => ({ startPaceMic: vi.fn() }));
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
const field = (label: string) => {
  const controls = host.querySelectorAll<HTMLSelectElement | HTMLTextAreaElement>("select[aria-label],textarea[aria-label]");
  const control = [...controls].find((item) => item.getAttribute("aria-label") === label)
    ?? [...host.querySelectorAll("label")].find((item) => item.textContent?.startsWith(label))
    ?.querySelector<HTMLSelectElement | HTMLTextAreaElement>("select,textarea");
  if (!control) throw Error("Missing " + label);
  return control;
};
const change = async (label: string, value: string) => {
  const control = field(label);
  const prototype = control instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLTextAreaElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(control, value);
    control.dispatchEvent(new Event(control instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
};

async function pressRecorder(label: string) {
  const button = host.querySelector<HTMLButtonElement>(`[data-moment-capture] button[aria-label="${label}"]`);
  if (!button) throw Error("No recorder button " + label);
  await act(async () => button.click());
  await settle();
}
const shown = () => [...host.querySelectorAll("[data-train-clip]")].map((n) => n.getAttribute("data-train-clip"));

it("saves the demo, experiment and eval in Chat and reopens their exact evidence from the tabs", async () => {
  const clip = { title: "Katie McLaughlin", words: "In this case, plus … Who can see where the problem starts?",
    url: "/katie.mp4", start_ms: 220490, end_ms: 223970 };
  const demo = { kind: "demonstration", id: "demo-1", filename: "founder-demo.m4a", duration_ms: 3900, measured: true };
  const comparison = { word: "plus", demo_id: "demo-1",
    original: { ms: 580 }, coach_demo: { ms: 400 }, delta_ms: -180 };
  const comparisonMessage = { kind: "exchange", id: "gap-1", question: "Compare the pause", reply: "", comparison };
  let uploaded = false;
  let compared = false;
  const activity: object[] = [];
  let approval: { delivery: string; version: number; demo: typeof demo } | undefined;
  vi.mocked(bffFetch).mockImplementation(async (path, request) => {
    const url = String(path);
    if (url.includes("/founder-chat?activity=")) {
      const kind = new URL(url, "https://example.test").searchParams.get("activity");
      return { kind: "response", ok: true, status: 200, headers: new Headers(), body: {
        items: activity.filter((work) => (work as { kind: string }).kind === kind), next_offset: null,
      } };
    }
    if (url.endsWith("/founder-chat")) {
      if (request?.body instanceof FormData) {
        expect((request.body.get("audio") as File).name).toBe(demo.filename);
        uploaded = true;
      }
      const json = request?.json as { action?: string; delivery?: string; demo_id?: string; word?: string;
        comparison_id?: string; expected?: string } | undefined;
      if (json?.action === "compare") {
        expect(json).toMatchObject({ demo_id: demo.id, word: "plus" });
        compared = true;
      }
      if (json?.action === "experiment" || json?.action === "evaluation") {
        expect(json.comparison_id).toBe(comparisonMessage.id);
        activity.push({ id: json.action, kind: json.action, title: clip.title, reference: null,
          comparison_id: json.comparison_id, comparison, expected: json.expected, passed: false });
      }
      if (json?.action === "approve") {
        expect(uploaded && json.demo_id === demo.id).toBe(true);
        approval = { delivery: json.delivery!, version: 1, demo };
      }
      return { kind: "response", ok: true, status: 200, headers: new Headers(), body: {
        clip, can_ask: true, delivery: "Pause after plus.", messages: [...(uploaded ? [demo] : []),
          ...(compared ? [comparisonMessage] : [])], approval, activity,
      } };
    }
    return { kind: "response", ok: true, status: 200, headers: new Headers(), body: { items: [], next_offset: null } };
  });
  await act(async () => root.render(<AiWorkbench initialView={{ tab: "chat" }} />));
  await settle();
  expect(host.querySelector('[data-chat-mic][aria-label="Record coach demonstration"]')).toBeTruthy();
  await act(async () => host.querySelector<HTMLButtonElement>("[data-chat-files]")!.click());
  await press("Upload recording");
  const picker = host.querySelector<HTMLInputElement>("[data-chat-file-pick]")!;
  await act(async () => {
    Object.defineProperty(picker, "files", { value: [new File(["audio"], demo.filename, { type: "audio/mp4" })] });
    picker.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await act(async () => host.querySelector<HTMLButtonElement>("[data-chat-send]")!.click());
  await settle();
  expect(host.textContent).toContain(demo.filename);
  await press("Compare a pause");
  await press("Compare");
  expect(host.textContent).toContain("580 ms");
  expect(host.textContent).toContain("400 ms");
  expect(host.textContent).toContain("The coach demo is 180 ms shorter.");
  await press("Save experiment");
  expect(host.textContent).toContain("Saved in Experiments");
  await press("Save eval");
  await act(async () => {
    const expected = host.querySelector<HTMLSelectElement>("select")!;
    expected.value = "longer";
    expected.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await press("Save");
  expect(host.textContent).toContain("Saved in Evals");
  expect(host.textContent).toContain("Didn’t match");
  await press("Accept in Library");
  const selectedTab = () => host.querySelector('button[aria-pressed="true"]')?.textContent;
  expect(selectedTab()).toBe("Chat");
  expect(host.textContent).toContain("Accepted in Library · Version 1");
  await press("Library");
  await press("Katie McLaughlinAccepted in Library · " + clip.words);
  expect(selectedTab()).toBe("Library");
  expect(host.textContent).toContain("Accepted in Library · Version 1");
  expect(host.textContent).toContain("Pause after plus.");
  expect(host.querySelector('[data-compact-player] audio[src$="/audio/demo-1"]')).toBeTruthy();
  expect(new URL(window.location.href).searchParams.get("audit")).toBe("katie");
  await press("Experiments");
  expect(host.textContent).toContain("The coach demo is 180 ms shorter.");
  await press("Katie McLaughlin");
  expect(selectedTab()).toBe("Chat");
  await press("Evals");
  expect(host.textContent).toContain("Didn’t match");
  await press("Katie McLaughlin");
  expect(selectedTab()).toBe("Chat");
  expect(host.textContent).toContain("Accepted in Library · Version 1");
});

it("reviews a Take blind from Chat and keeps the approved passage in Chat", async () => {
  const take = { id: "real-take", take_index: 2, created_at: "2026-12-01T10:00:00Z" };
  const path = "/api/v2/user/speaking-patterns/real-takes";
  const observation = { kind: "error", description: "The decision deserves more room.", words: "Decision." };
  const clip = { title: "Take 2", words: observation.words, observation: observation.description,
    url: "/take.wav", start_ms: 500, end_ms: 800 };
  const proposal = { rewrite: "The decision is made.", delivery: "", appraisal: "", version: "picker-1",
    exercise: { tool: "none", direction: "none", line: "", instruction: "", goal: "", pause_after: null } };
  const coaching = { ...proposal, coaching_text: "Give the decision room to register." };
  const manifest = { type: "manifest", purpose: "coach_pilot", coverage: "partial" };
  const row = { component: "moment_picker", target: { decision: "coach", observation: observation.description } };
  const jsonl = [manifest, row].map((line) => JSON.stringify(line)).join("\n") + "\n";
  let reviewed = false;
  let approved: object | undefined;
  vi.mocked(bffFetch).mockImplementation(async (input, request) => {
    const url = String(input);
    let body: object = { clip, messages: [], can_ask: true, take_approval_version: approved ? 1 : null };
    if (url.endsWith("/founder-chat/training")) {
      expect(approved).toBeTruthy();
      expect(request?.json).toMatchObject({ take_id: take.id, scope: "take", format: "pilot-jsonl-v1" });
      if ((request?.json as { action?: string }).action === "export") {
        expect(request?.json).toMatchObject({ fingerprint: "preview-id" });
        body = { filename: "take-training-pilot-partial.jsonl", jsonl };
      } else {
        body = { approval_version: null, split: "train", speaker_code: "spk_fixture", fingerprint: "preview-id",
          rows: [row], manifest, missing: ["intervention_picker", "mistral_coaching_writer"] };
      }
    }
    if (url.startsWith(path + "?")) {
      const library = url.includes("room=library");
      const items = library && !approved ? [] : [library ? { take, review_id: "r", words: observation.words } : { take }];
      body = { items, next_offset: null };
    }
    if (url.split("?")[0] === path + "/real-take") {
      const json = request?.json as { action?: string } | undefined;
      if (json?.action === "observe") {
        expect(json).toMatchObject({ description: observation.description, kind: "error", blind: true, guided: true });
        expect(json).not.toHaveProperty("nomination_id");
        reviewed = true;
        body = { review_id: "r", version: 0 };
      } else if (json?.action === "approve") {
        expect(reviewed).toBe(true);
        expect(json).toMatchObject({ stamps: { spot: "changed", exercise: "skip", note: "skip" },
          coaching_text: coaching.coaching_text, coaching_text_stamp: "yes", rewrite: "", rewrite_stamp: "keep_original",
          feedforward_skipped: true, intervention: { exercise: { tool: "none" }, decision: "approve" } });
        approved = json;
        body = { review_id: "r", version: 1 };
      } else {
        const window = { start_ms: 500, end_ms: 800 };
        const versions = approved ? [{ version: 1, approved, better_take_id: null }] : [];
        body = { take, playback: { url: clip.url, duration_ms: 1000 }, blind_pass_complete: reviewed, review_moments: [window],
          words: [{ ...window, text: observation.words }], better_takes: [],
          reviews: reviewed ? [{ ...window, id: "r", observation, nomination: null, proposal, coaching, versions }] : [] };
      }
    }
    return { kind: "response", ok: true, status: 200, headers: new Headers(), body };
  });
  await act(async () => root.render(<AiWorkbench initialView={{ tab: "chat" }} />));
  await settle();
  await press("Review a Take");
  const takeButton = host.querySelector<HTMLButtonElement>('[aria-label="Real Takes"] button')!;
  await act(async () => takeButton.click());
  await settle();
  expect(host.textContent).not.toContain("Proposed fragments");
  expect(host.textContent).not.toContain(proposal.rewrite);
  expect(() => field("What did you hear? (optional)")).toThrow();
  expect(field("Your judgment").value).toBe("");
  await press("Save observation");
  expect(reviewed).toBe(false);
  await change("Your judgment", "error");
  await change("What did you hear? (optional)", observation.description);
  await press("Save observation");
  await press("Discuss in Chat");
  expect(new URL(window.location.href).searchParams.get("review")).toBe("r");
  expect(host.textContent).not.toContain("Preview training data");
  await press("Edit review");
  expect(approved).toBeUndefined();
  expect(field("Coaching text").value).toBe(observation.description);
  expect(() => field("Right coaching text and wording?")).toThrow();
  await press("Use suggestion");
  expect(field("Coaching text").value).toBe(coaching.coaching_text);
  await press("Next");
  expect(field("Rephrasing").value).toBe(proposal.rewrite);
  await press("Keep original");
  expect(field("Rephrasing").value).toBe(observation.words);
  await press("Next");
  await press("Skip");
  await press("Accept in Library");
  expect(approved).toBeTruthy();
  expect(host.querySelector('button[aria-pressed="true"]')?.textContent).toBe("Chat");
  expect(host.querySelector<HTMLAnchorElement>('a[href*="tab=library"]')?.textContent).toBe("Open saved example in Library");
  await press("Preview training data");
  expect(host.textContent).toContain("Pilot data · Partial export");
  expect(host.querySelector("pre")?.textContent).toContain(observation.description);
  expect(host.textContent).toContain("Waiting for a usable judgment · Intervention Picker, Mistral");
  expect([...host.querySelectorAll("button")].find((item) => item.textContent === "Download JSONL")?.disabled).toBe(false);
  const createObjectURL = vi.fn((_file: Blob) => "blob:pilot-export");
  const clicked: HTMLAnchorElement[] = [];
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push(this);
  });
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = createObjectURL;
    static revokeObjectURL = vi.fn();
  });
  try {
    await press("Download JSONL");
    const [download] = clicked;
    expect(download.download).toBe("take-training-pilot-partial.jsonl");
    const [blob] = createObjectURL.mock.calls[0];
    expect(blob.type).toBe("application/x-ndjson");
    const content = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(blob);
    });
    expect(content).toBe(jsonl);
  } finally {
    click.mockRestore();
    vi.unstubAllGlobals();
  }

  await press("Library");
  expect(host.textContent).not.toContain("The library is empty.");
  const savedTake = host.querySelector<HTMLButtonElement>('[aria-label="Real Takes"] button')!;
  await act(async () => savedTake.click());
  await settle();
  const savedUrl = new URL(window.location.href);
  expect(Object.fromEntries(savedUrl.searchParams)).toMatchObject({ tab: "library", take: take.id, review: "r" });
  await press("Edit coaching");
  expect(field("Coaching text").value).toBe(coaching.coaching_text);
});


it("revoices a saved coach recording with the written direction and keeps both players", async () => {
  const demo = { source: "coach_recording" as const, audio: "Y29hY2g=", content_type: "audio/webm" };
  const rendered = { source: "elevenlabs_coach" as const, audio: "c3BlYWtlcg==", content_type: "audio/mpeg",
    receipt: "signed-render", coach_demo: demo, delivery_direction: "A more energetic delivery." };
  const onExample = vi.fn();
  const exercise = { tool: "rehearse" as const, direction: "say_it", line: "The deadline is Friday.",
    instruction: "Give the deadline a moment.", goal: "Make the deadline clear.", pause_after: null };
  vi.mocked(bffFetch).mockImplementation(async (_path, options) => {
    const request = options?.json as Record<string, unknown>;
    if (request.action === "read_example") {
      expect(request.version).toBe(1);
      return { kind: "response", ok: true, status: 200, headers: new Headers(), body: demo };
    }
    expect(request).toMatchObject({ action: "preview_coach_voice", review_id: "review", guided: true,
      version: 1, exercise, delivery_direction: "A more energetic delivery." });
    expect(request).not.toHaveProperty("example");
    return { kind: "response", ok: true, status: 200, headers: new Headers(), body: rendered };
  });
  function mount(example: typeof rendered | null) {
    return <ReviewDemonstration active locale="en" path="/take/review" reviewId="review" exercise={exercise}
      exactLine={exercise.line} voxtral={false} example={example} onExample={onExample}
      savedExample={1} video={undefined} onVideo={() => undefined} disabled={false} onBusy={() => undefined} compactReview />;
  }
  await act(async () => root.render(mount(null)));
  await settle();
  expect(host.querySelector('audio[aria-label="Coach audio"]')?.getAttribute("src")).toContain(demo.audio);
  const directionDisclosure = host.querySelector<HTMLDetailsElement>("details");
  expect(directionDisclosure?.open).toBe(false);
  await act(async () => directionDisclosure?.querySelector("summary")?.click());
  expect(directionDisclosure?.open).toBe(true);
  await change("Delivery direction (optional)", "A more energetic delivery.");
  await press("Generate in the speaker’s voice");
  expect(onExample).toHaveBeenCalledWith(rendered);
  await act(async () => root.render(mount(rendered)));
  await settle();
  expect(host.querySelector('audio[aria-label="Coach audio"]')?.getAttribute("src")).toContain(demo.audio);
  expect(host.querySelector('audio[aria-label="Coach-guided example in the speaker’s voice"]')?.getAttribute("src")).toContain(rendered.audio);
});

it("shows the suggested delivery while audio renders and keeps it available for retry", async () => {
  const draft = "Pause just before the deadline.";
  const edited = "Leave a short beat before the deadline.";
  let finishFirstRender!: (body: object) => void;
  const firstRender = new Promise<object>((resolve) => { finishFirstRender = resolve; });
  const calls: Record<string, unknown>[] = [];
  vi.mocked(bffFetch).mockImplementation(async (_path, options) => {
    const input = options?.json as Record<string, unknown>;
    calls.push(input);
    const body = input.action === "prepare_feedforward"
      ? { run: String(input.direction || "first"), direction: input.direction || draft, count: 1 }
      : input.run === "first" ? await firstRender : { media: { audio: "c3BlYWtlcg==", content_type: "audio/mpeg" } };
    return { kind: "response", ok: true, status: 200, headers: new Headers(), body };
  });
  await act(async () => root.render(<FeedforwardExperiment active locale="en" path="/take/review" reviewId="review"
    original={<span>Original Take player</span>} exercise={NO_EXERCISE} voxtral disabled={false}
    onBusy={vi.fn()} onBlind={vi.fn()} onExample={vi.fn()} />));
  await settle();
  expect(field("Voxtral delivery instructions").value).toBe(draft);
  expect(field("ElevenLabs delivery instructions").value).toBe(draft);
  expect(host.querySelector('audio[aria-label="Play Voxtral feedforward"]')).toBeNull();
  expect(host.querySelector('[aria-label="Voxtral"] [role="status"]')?.textContent).toContain("Preparing audio");
  await change("Voxtral delivery instructions", edited);
  await act(async () => finishFirstRender({ error: "COACH_VOICE_CHECK_FAILED" }));
  expect(host.querySelector('[aria-label="Voxtral"] [role="alert"]')?.textContent).toContain("audio check");
  expect(field("Voxtral delivery instructions").value).toBe(edited);
  await press("Generate with Voxtral");
  expect(calls.at(-2)).toMatchObject({ action: "prepare_feedforward", providers: ["voxtral"], direction: edited });
  expect(host.querySelector('audio[aria-label="Play Voxtral feedforward"]')).not.toBeNull();
});

it("can generate an on-demand ElevenLabs preview when automatic drafting failed", async () => {
  const draft = "Read the original words at an even pace.";
  vi.mocked(bffFetch).mockImplementation(async (_path, options) => {
    const input = options?.json as Record<string, unknown>;
    const headers = new Headers();
    const providers = input.providers as string[] | undefined;
    if (providers?.includes("voxtral")) {
      return { kind: "response", ok: false, status: 503, headers, body: { error: "Could not draft instructions." } };
    }
    const body = input.action === "prepare_feedforward"
      ? { run: "eleven", direction: draft, count: 1 }
      : { media: { audio: "c3BlYWtlcg==", content_type: "audio/mpeg" } };
    return { kind: "response", ok: true, status: 200, headers, body };
  });
  await act(async () => root.render(<FeedforwardExperiment active locale="en" path="/take/review" reviewId="review"
    original={null} exercise={NO_EXERCISE} voxtral={false} disabled={false}
    onBusy={vi.fn()} onBlind={vi.fn()} onExample={vi.fn()} />));
  await settle();
  expect(field("ElevenLabs delivery instructions").value).toBe("");
  await press("Generate with ElevenLabs");
  expect(vi.mocked(bffFetch).mock.calls[1][1]?.json).toMatchObject({ automatic: true, providers: ["elevenlabs"] });
  expect(field("ElevenLabs delivery instructions").value).toBe(draft);
  expect(host.querySelector('audio[aria-label="Play ElevenLabs feedforward"]')).not.toBeNull();
});

it("uses one recording and one direction for six shuffled clips and reveals the labels after review", async () => {
  const demo = { source: "coach_recording" as const, audio: "Y29hY2g=", content_type: "audio/webm" };
  const media = { audio: "c3BlYWtlcg==", content_type: "audio/mpeg" };
  const direction = "Read the passage slightly slower than the original.";
  const received: Record<string, unknown>[] = [];
  vi.mocked(bffFetch).mockImplementation(async (_path, options) => {
    const input = options?.json as Record<string, unknown>;
    received.push(input);
    let body: object = demo;
    if (input.action === "prepare_feedforward") {
      body = { run: input.blind ? "sealed-batch" : "sealed-preview", direction, count: input.blind ? 6 : 1 };
    } else if (input.action === "render_feedforward") {
      body = input.run === "sealed-batch" && input.index === 2 ? { attempt: "failed-2" }
        : { attempt: `attempt-${input.index}`, media };
    } else if (input.action === "reveal_feedforward") {
      const judgments = input.judgments as { status: string; scores?: number[] }[];
      body = { results: judgments.map((judgment, index) => ({
        provider: index < 3 ? "elevenlabs" : "voxtral", guidance: ["recording", "written", "both"][index % 3],
        model: "synthetic-model", status: judgment.status, scores: judgment.scores, error: null,
      })) };
    }
    return { kind: "response", ok: true, status: 200, headers: new Headers(), body };
  });
  const onExample = vi.fn();
  await act(async () => root.render(<FeedforwardExperiment active locale="en" path="/take/review" reviewId="review"
    original={<span>Original Take player</span>} exercise={NO_EXERCISE} savedVersion={1} voxtral disabled={false}
    onBusy={vi.fn()} onBlind={vi.fn()} onExample={onExample} />));
  await settle();
  const preparations = () => received.filter((request) => request.action === "prepare_feedforward");
  expect(preparations()).toEqual([expect.objectContaining({ automatic: true, providers: ["voxtral"], guidance: "written" })]);
  expect(host.querySelector<HTMLInputElement>('[aria-label="Use written instructions"]')?.checked).toBe(false);
  expect(host.querySelector<HTMLInputElement>('[aria-label="Use coach demonstration"]')?.checked).toBe(true);
  expect(host.querySelector('audio[aria-label="Play ElevenLabs feedforward"]')).toBeNull();
  await press("Generate with ElevenLabs");
  expect(preparations().at(-1)).toMatchObject({ providers: ["elevenlabs"], direction, guidance: "written" });
  await press("Generate selected");
  expect(preparations().at(-1)).toMatchObject({ providers: ["voxtral"], demo, guidance: "recording", direction: "" });
  await press("Run all six");
  expect(preparations().at(-1)).toMatchObject({ blind: true, direction, demo });
  expect(received.filter((request) => request.action === "render_feedforward" && request.run === "sealed-batch")
    .map(({ index, demo: snapshot }) => ({ index, snapshot }))).toEqual(
    Array.from({ length: 6 }, (_, index) => ({ index, snapshot: demo })));
  expect(host.textContent).toContain("Blind listening");
  expect(host.textContent).toContain("Original Take player");
  expect(host.textContent).not.toMatch(/ElevenLabs|Voxtral|synthetic-model/);
  expect(host.querySelector('audio[aria-label="Play clip A"]')).not.toBeNull();
  expect(host.textContent).not.toContain("Reveal results");
  for (const fieldset of host.querySelectorAll("fieldset")) {
    await act(async () => fieldset.querySelector<HTMLInputElement>('input[value="4"]')?.click());
  }
  await press("Save and next");
  await press("Flag changed words");
  for (let i = 0; i < 3; i++) await press("Skip clip");
  await press("Reveal results");
  expect(received.at(-1)).toMatchObject({ action: "reveal_feedforward", judgments: [
    { status: "rated", scores: [4, 4, 4] }, { status: "changed_words" }, { status: "failed" },
    { status: "skipped" }, { status: "skipped" }, { status: "skipped" },
  ] });
  expect(host.textContent).toContain("ElevenLabs · Recording only");
  expect(host.textContent).toContain("Voxtral · Written and recording");
  expect(host.querySelectorAll("audio")).toHaveLength(5);
  expect(onExample).not.toHaveBeenCalled();
  await press("Back to demonstration");
  await press("Listen blind");
  expect(host.textContent).toContain("Comparison results");
});

it("labels one uploaded Take moment at a time and resumes at the first unsaved passage", async () => {
  const base = "/api/v2/user/speaking-patterns/real-takes";
  const take = { id: "whole-upload", take_index: 1, created_at: "2026-12-05T10:00:00Z" };
  const moments = [
    { start_ms: 500, end_ms: 5700 }, { start_ms: 6100, end_ms: 11600 },
    { start_ms: 12000, end_ms: 15500 }, { start_ms: 16000, end_ms: 18500 },
  ];
  const passages = ["Our deadline is Friday.", "Here's the reason.", "That's the plan.", "Can you hear this?"];
  const words = moments.flatMap(({ start_ms, end_ms }, index) => {
    const tokens = passages[index].split(" ");
    const boundary = (wordIndex: number) => start_ms + Math.round((end_ms - start_ms) * wordIndex / tokens.length);
    return tokens.map((text, wordIndex) => ({ text, start_ms: boundary(wordIndex), end_ms: boundary(wordIndex + 1) }));
  });
  const proposal = { rewrite: "Picker wording.", delivery: "", appraisal: "", version: "picker-1",
    exercise: { tool: "none", direction: "none", line: "", instruction: "", goal: "", pause_after: null } };
  const reviews: { id: string; start_ms: number; end_ms: number; observation: { kind: string; description: unknown; words: string } }[] = [];
  let declined: object | undefined;
  let reinforced: object | undefined;
  let firstCommand: unknown;
  vi.mocked(bffFetch).mockImplementation(async (path, request) => {
    const url = String(path);
    let body: object = { clip: { title: "Test audio", words: "" }, messages: [] };
    if (url.startsWith(base + "?")) {
      body = url.includes("view=progress")
        ? { takes_reviewed: 0, takes_to_review: 1, reviewed_fragments: 0, first_picker_target: 200 }
        : { items: [{ take }], next_offset: null };
    }
    if (url.split("?")[0] === base + "/" + take.id) {
      if (request?.method === "POST") {
        const label = request.json as Record<string, unknown>;
        if (label.action === "approve") {
          if (label.review_id === "review-0") {
            expect(label).toMatchObject({ guided: true, version: 1,
              intervention: { decision: "reject", reason: "Review this in its wider context." } });
            declined = label;
          } else {
            expect(label).toMatchObject({ guided: true, review_id: "review-1", version: 1,
              stamps: { spot: "changed", exercise: "skip", note: "skip" },
              coaching_text: "Keep the reason firm and steady.", coaching_text_stamp: "changed",
              rewrite: "", rewrite_stamp: "skip", feedforward_skipped: true,
              intervention: { decision: "approve", exercise: { tool: "none" } } });
            reinforced = label;
          }
          return { kind: "response", ok: true, status: 200, headers: new Headers(), body: { review_id: label.review_id, version: 1 } };
        }
        if (!firstCommand) {
          firstCommand = label.command_id;
          return { kind: "response", ok: false, status: 503, headers: new Headers(), body: {} };
        }
        const index = reviews.length;
        if (!index) expect(label.command_id).toBe(firstCommand);
        expect(label).toMatchObject({ action: "observe", blind: true, guided: true, ...moments[index],
          kind: ["error", "praise", "control", "unsure"][index], description: ["", "The reason lands.", "", ""][index] });
        const id = "review-" + index;
        reviews.push({ ...moments[index], id, observation: { kind: String(label.kind), description: label.description, words: passages[index] } });
        body = { review_id: id, version: 0 };
      } else {
        const complete = reviews.length === moments.length;
        body = { take, words, review_moments: moments, blind_pass_complete: complete, better_takes: [],
          reviews: reviews.map((item, index) => {
            const approval = [declined, reinforced][index];
            return { ...item, nomination: null, proposal: complete ? proposal : null,
              versions: approval ? [{ version: 1, approved: approval, better_take_id: null }] : [],
              coaching: complete && ["error", "praise"].includes(item.observation.kind) ? { ...proposal, coaching_text: "Draft feedback." } : null };
          }),
          playback: { url: "/take.wav", duration_ms: 18900 } };
      }
    }
    return { kind: "response", ok: true, status: 200, headers: new Headers(), body };
  });
  const openTake = async () => {
    const row = host.querySelector<HTMLButtonElement>('[aria-label="Real Takes"] button')!;
    await act(async () => row.click());
    await settle();
  };
  const hear = async (label: string, note: string) => {
    await change("Your judgment", label);
    expect(field("What did you hear? (optional)").required).toBe(false);
    expect(field("Your judgment").form?.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);
    await change("What did you hear? (optional)", note);
    await press("Save observation");
  };

  await act(async () => root.render(<AiWorkbench initialView={{ tab: "waiting" }} />));
  await settle();
  await openTake();
  expect(host.querySelector('button[aria-pressed="true"]')?.textContent).toBe("Chat");
  const passageAudio = () => [...host.querySelectorAll<HTMLAudioElement>("form [data-compact-player] audio")]
    .find((audio) => !audio.closest("details"))!;
  const observationForm = () => field("Your judgment").form!;
  expect(passageAudio().getAttribute("src")).toBe("/take.wav");
  expect(passageAudio().currentTime).toBe(0.5);
  await press("Choose a fragment");
  expect(field("First word").value).toBe("0");
  expect(field("Last word").value).toBe("3");
  expect(host.querySelector("form p")?.textContent).toBe(passages[0]);
  await change("Last word", "1");
  expect(host.querySelector("form p")?.textContent).toBe("Our deadline");

  await press("Back");
  expect(host.textContent).toContain(passages[0]);
  expect(host.textContent).not.toContain(passages[1]);
  expect(() => field("First word")).toThrow();
  expect(field("Your judgment").value).toBe("");
  expect(() => field("What did you hear? (optional)")).toThrow();

  await change("Your judgment", "error");
  expect(field("What did you hear? (optional)").required).toBe(false);
  expect(observationForm().querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);
  await press("Save observation");
  expect(host.textContent).toContain("Couldn’t open or save this review");
  expect(field("Your judgment").value).toBe("error");
  await press("Save observation");
  expect(host.textContent).toContain(passages[1]);
  expect(host.textContent).not.toContain("Original Picker suggestion");
  expect(field("Your judgment").value).toBe("");
  expect(() => field("What did you hear? (optional)")).toThrow();

  await press("Back");
  await openTake();
  expect(host.textContent).toContain("First pass · 1 / 4");
  expect(passageAudio().currentTime).toBe(6.1);
  await hear("praise", "The reason lands.");
  await press("Choose a fragment");
  expect(field("First word").value).toBe("7");
  expect(field("Last word").value).toBe("9");
  expect(host.querySelector("form p")?.textContent).toBe(passages[2]);
  await press("Back");
  expect(host.textContent).toContain(passages[2]);
  for (const kind of ["control", "unsure"]) {
    await change("Your judgment", kind);
    expect(() => field("What did you hear? (optional)")).toThrow();
    expect(observationForm().querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);
    await press("Save observation");
    if (kind === "control") {
      expect(host.textContent).toContain("First pass · 3 / 4");
      expect(host.textContent).not.toContain("Original Picker suggestion");
    }
  }
  expect(host.querySelector('[aria-label="Review coaching"]')?.textContent).toMatch(/1\s*\/\s*2/);
  expect(host.textContent).not.toContain("Save observation");
  expect(field("Coaching text").value).toBe("Draft feedback.");
  expect(host.textContent).toContain("Original Picker suggestion");
  expect(host.textContent).not.toContain("Accept in Library");
  await change("Review note", "Review this in its wider context.");
  await press("Reject proposal");
  expect(declined).toBeDefined();
  expect(host.querySelector('[aria-label="Review coaching"]')?.textContent).toMatch(/2\s*\/\s*2/);
  expect(host.textContent).not.toContain("Accepted in Library");

  expect(field("Praise text").value).toBe("The reason lands.");
  await change("Praise text", "Keep the reason firm and steady.");
  await press("Next");
  expect(field("Rephrasing").value).toBe(proposal.rewrite);
  await press("Skip");
  expect(() => field("Exercise")).toThrow();
  await press("Skip");
  await press("Accept in Library");
  expect(reinforced).toBeDefined();
  expect(host.textContent).toContain("Accepted in Library");

  await change("Saved reviews", "review-1");
  expect(host.textContent).toContain("Feedforward skipped");
  await press("Edit coaching");
  expect(field("Praise text").value).toBe("Keep the reason firm and steady.");
});

it("keeps Act it in Recorded examples and shows the Real Take review and collection counts", async () => {
  const paths: string[] = [];
  vi.mocked(bffFetch).mockImplementation(async (path) => {
    const url = String(path);
    paths.push(url);
    const body = url.includes("view=progress")
      ? { takes_reviewed: 2, takes_to_review: 5, reviewed_fragments: 9, first_picker_target: 200 }
      : url.includes("real-takes")
        ? { items: [
          { take: { id: "take-1", take_index: 1, created_at: "2026-12-02T09:30:00Z" }, reviewed: true },
          { take: { id: "take-2", take_index: 2, created_at: "2026-12-02T09:31:00Z" }, reviewed: false },
        ], next_offset: null }
        : { recordings: [{ session_id: "acted-1", pattern: "Filler words example", status: "ready",
          vv: true, clips: [] }], names: [] };
    return { kind: "response", ok: true, status: 200, body, headers: new Headers() };
  });
  await act(async () => root.render(<AiWorkbench />));
  await settle();
  const counts = host.querySelector('[aria-label="First Picker training"]');
  expect([...counts!.querySelectorAll("dt,dd")].map((element) => element.textContent)).toEqual([
    "Takes reviewed", "2", "Takes to review", "5",
  ]);
  expect(counts?.textContent).toContain("9 / 200 reviewed fragments");
  expect(host.querySelector('[aria-label="Real Takes"]')?.textContent).toContain("To review");
  expect(paths.some((path) => path.endsWith("/acted"))).toBe(false);
  expect(host.textContent).not.toContain("Filler words example");

  await press("Experiments");
  await press("Recorded examplesRecord, import and review example clips.");
  expect(host.textContent).toContain("Filler words example");
  expect(host.textContent).toContain("Record a moment");
  expect(host.querySelector('[aria-label="Real Takes"]')).toBeNull();
});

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

it("the waiting room lists a moment and opens its before and after", async () => {
  const base = vi.mocked(bffFetch).getMockImplementation()!;
  let measured = false;
  let accepted = false;
  const reviewed = { line: "We start.", audio: "QQ==", snippet_id: "c1", receipt: "heard" };
  let saved: unknown;
  vi.mocked(bffFetch).mockImplementation(async (path, options) => {
    const url = String(path);
    const response = (body: object) => ({ kind: "response" as const, ok: true, status: 200, headers: new Headers(), body });
    if (url.endsWith("/acted")) {
      return response({
        recordings: [{ session_id: "s1", pattern: "Rushing", role: "error", kind: "error", status: "ready",
          snippet_id: "c1", accepted, vv: measured, duration_ms: 11000, words: "We rush.", src: "https://a",
          clips: [] }, ...(accepted ? [{ session_id: "s2", role: "correct", pair_of: "s1",
          status: "ready", words: "We start in March.", src: "https://human" }] : [])],
        names: ["Rushing"],
      });
    }
    if (url.endsWith("/moment")) {
      const request = options?.json as Record<string, unknown>;
      if (request.action === "measure") measured = true;
      if (request.action === "accept") { saved = request.preview; accepted = true; }
      return response(accepted ? { ...reviewed, receipt: undefined, saved: true } : reviewed);
    }
    return base(path, options);
  });
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("Waiting room");
  const sectionButtons = [...host.querySelectorAll("button")].filter((button) =>
    ["App Takes", "Waiting room", "Library"].includes(button.textContent?.trim() ?? ""));
  expect(sectionButtons.map((button) => button.textContent?.trim())).toEqual(["App Takes", "Waiting room", "Library"]);
  expect(sectionButtons.map((button) => button.getAttribute("aria-pressed"))).toEqual(["false", "true", "false"]);
  expect(host.textContent).not.toContain("Corpus");
  expect(host.textContent).toContain("Rushing");
  expect(host.textContent).toContain("VV suite off");
  await press("Library");
  expect(host.textContent).toContain("The library is empty.");
  await press("Waiting room");
  await press("Measure");
  await press("Open");
  expect(host.textContent).not.toContain("Measure");
  const player = host.querySelector("[data-right-audio]")!;
  expect(player.getAttribute("src")).toBe("data:audio/wav;base64,QQ==");
  expect([...host.querySelectorAll("button")].find((button) => button.textContent === "Accept")?.disabled).toBe(true);
  await act(async () => { player.dispatchEvent(new Event("ended")); });
  await press("Accept");
  expect(saved).toEqual(reviewed);
  expect(host.textContent).not.toContain("Rushing");
  await press("Library");
  expect(host.textContent).toContain("Accepted");
  await press("Open");
  expect(host.querySelector("[data-right-audio]")?.getAttribute("src")).toBe("data:audio/wav;base64,QQ==");
  expect(host.textContent).toContain("Better take");
  expect(host.textContent).toContain("We start in March.");
  expect(host.querySelector('audio[src="https://human"]')).not.toBeNull();
});

it("a dropped check can be tried again, and one recording is enough", async () => {
  class FakeRecorder {
    static isTypeSupported() { return true; }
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
  const suiteChecks: Array<() => Promise<void>> = [];
  const realTimeout = global.setTimeout.bind(global);
  vi.spyOn(global, "setTimeout").mockImplementation(((fn: TimerHandler, ms?: number) => {
    if (ms === 3000 || ms === 2000) {
      (ms === 3000 ? waits : suiteChecks).push(fn as () => Promise<void>);
      return 0 as unknown as ReturnType<typeof setTimeout>;
    }
    return realTimeout(fn as () => void, ms);
  }) as unknown as typeof setTimeout);
  let uploaded: FormData | undefined;
  let ready = false;
  let measured = false;
  const asked: string[] = [];
  const base = vi.mocked(bffFetch).getMockImplementation()!;
  vi.mocked(bffFetch).mockImplementation(async (path, options) => {
    const url = String(path);
    if (url.includes("/acted/acted-1")) {
      asked.push(url);
      if (!ready) return { kind: "response", ok: false, status: 502, headers: new Headers(), body: null };
      return { kind: "response", ok: true, status: 200, headers: new Headers(),
        body: { session_id: "acted-1", status: "ready", pattern: "Clear opening", kind: "praise", role: "error",
          vv: measured, clips: [{ snippet_id: "a1", words: "We start in March." }] } };
    }
    if (url.includes("/training-imports/")) throw new Error("the whole library must not be polled");
    if (url.endsWith("/acted") && options?.method === "POST") {
      uploaded = options.body as FormData;
      return { kind: "response", ok: true, status: 202, body: { session_id: "acted-1" }, headers: new Headers() };
    }
    if (url.endsWith("/acted")) {
      return { kind: "response", ok: true, status: 200, headers: new Headers(), body: {
        recordings: ready ? [{ session_id: "acted-1", pattern: "Clear opening", role: "error", kind: "error", status: "ready",
          accepted: false, vv: true, duration_ms: 18000, words: "We start in March.", clips: [] }] : [],
        names: ["Clear opening"],
      } };
    }
    return base(path, options);
  });
  try {
    await act(async () => root.render(<TrainingPanel />));
    await settle();
    await press("Library");
    await press("Record a moment");
    await press("Praise");
    expect(host.querySelector('[data-chat-mic]')).toBeNull();
    await press("Next");
    const own = host.querySelector<HTMLInputElement>("input[aria-label='Name it yourself']")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(own, "Clear opening");
      own.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await press("Next");
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    try {
      await pressRecorder("Start recording");
      const bar = host.querySelector("[data-chat-capture]");
      expect(host.textContent).toContain("Recording started");
      expect(bar?.textContent).toContain("0:00");
      await act(async () => { vi.advanceTimersByTime(2250); });
      expect(bar?.textContent).toContain("0:02");
      await pressRecorder("Stop");
      expect(host.textContent).toContain("Recording finished");
      expect(host.querySelector('[data-moment-capture] audio')).not.toBeNull();
      expect(uploaded).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
    await pressRecorder("Save recording");
    expect(uploaded?.get("pattern")).toBe("Clear opening");
    expect(uploaded?.get("kind")).toBe("praise");
    expect((uploaded?.get("audio_file") as File | undefined)?.size).toBe(1);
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
    expect(host.textContent).not.toContain("Couldn’t finish writing out that recording.");
    expect(host.textContent).toContain("Clear opening");
    expect(host.querySelector('[data-train-act]')?.getAttribute('aria-pressed')).toBe("true");
    expect([...host.querySelectorAll("button")].find((button) => button.textContent === "Praises")
      ?.getAttribute("aria-pressed")).toBe("true");
    expect(host.textContent).toContain("VV suite off");
    measured = true;
    await act(async () => { await suiteChecks.shift()?.(); });
    expect(host.textContent).toContain("VV suite active");
  } finally {
    vi.unstubAllGlobals();
    vi.mocked(global.setTimeout).mockRestore();
  }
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

it("reviews a narrowed real Take blind and reopens its exact approved version from the Library", async () => {
  const take = { id: "real-take", take_index: 2, created_at: "2026-11-30T14:00:00Z" };
  const path = "/api/v2/user/speaking-patterns/real-takes";
  const detail = {
    take, playback: { url: "https://example.test/take.wav", duration_ms: 5000 },
    words: [
      { text: "Our", start_ms: 600, end_ms: 900 },
      { text: "decision", start_ms: 1000, end_ms: 1300 },
      { text: "lands", start_ms: 1350, end_ms: 1550 },
      { text: "today.", start_ms: 1600, end_ms: 1800 },
    ],
    reviews: [] as object[],
    better_takes: [],
    coverage: { review_set: "review-set", review_id: null as string | null },
    matched_feedback: { version: "mic-1", targets: {} },
  };
  const originalInstruction = "Say the line.";
  const coachDelivery = "Keep the last word audible.";
  const proposal = { version: "exact-take-intervention-1", rewrite: "", delivery: originalInstruction,
    appraisal: "You already have the words for this part.",
    exercise: { tool: "rehearse", direction: "say_it", line: "decision lands today.", instruction: originalInstruction,
      goal: "The listener can follow the decision.", pause_after: null } };
  const media = { audio: "UklGRg==", content_type: "audio/wav", receipt: "exact-next-review" };
  vi.mocked(bffFetch).mockImplementation(async (input, request) => {
    const url = String(input);
    const method = request?.method ?? "GET";
    const json = request?.json as Record<string, unknown> | undefined;
    calls.push({ method, url, json });
    let body: object = { recordings: [], names: [] };
    if (url.startsWith(path + "?")) {
      body = { items: [url.includes("room=library") ? { take, review_id: "r", words: "decision lands today." } : { take }], next_offset: null };
    }
    const observation = { kind: "error", description: "The last two words run together.", words: "decision lands today." };
    if (url === path + "/real-take") {
      if (json?.action === "preview_example" || json?.action === "read_example") body = media;
      else if (method === "POST") {
        detail.matched_feedback.targets = { pause: { reference: 11 / 150, tolerance: 0.1 } };
        if (json?.coverage_fingerprint === "review-set") detail.coverage.review_id = "r";
        detail.reviews = [{
          id: "r", start_ms: 1000, end_ms: 1800, observation,
          nomination: { relation: "narrowed", words: "Our decision lands today.", rewrite: "Original machine wording.",
            suggestion: { pattern: "Rushed" } },
          proposal,
          versions: json?.action === "approve" ? [
            { version: 1, approved: { rewrite: "Let’s decide today.", delivery: json.delivery, appraisal: proposal.appraisal, stamps: json.stamps,
              intervention: { ...(json.intervention as object), has_example: true } }, better_take_id: null },
          ] : [],
        }];
        body = { review_id: "r", version: json?.action === "approve" ? 1 : 0 };
      } else body = detail;
    }
    return { kind: "response", ok: true, status: 200, body, headers: new Headers() };
  });
  const clickTake = async () => {
    const button = host.querySelector<HTMLButtonElement>('[aria-label="Real Takes"] button');
    if (!button) throw Error("Real Take is missing");
    await act(async () => button.click());
    await settle();
  };
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("Waiting room");
  await clickTake();
  expect(host.textContent).not.toContain("Original machine wording.");
  expect(host.textContent).not.toContain("Proposed fragments");
  await change("First word", "1");
  await change("Last word", "3");
  await change("Your judgment", "error");
  await change("What did you hear?", "The last two words run together.");
  await press("Save observation");
  expect(calls.at(-2)?.json).toMatchObject({
    action: "observe", blind: true, start_ms: 1000, end_ms: 1800,
  });
  expect(host.textContent).toContain("Original machine wording.");
  expect(host.textContent).not.toContain("Use this wording");
  expect(host.querySelector<HTMLTextAreaElement>('[maxlength="1200"]')?.value).toBe("decision lands today.");
  expect(field("Delivery guidance").value).toBe("");
  expect(field("Retry instruction").value).toBe(originalInstruction);
  await change("Delivery guidance", coachDelivery);
  await change("Wording", "Let’s decide today.");
  const expectFreshInstruction = () => {
    expect(field("Retry instruction").value).toBe("");
    expect(field("What should improve?").value).toBe("");
    expect([...host.querySelectorAll("button")].find((button) => button.textContent === "Accept in Library")?.disabled).toBe(true);
  };
  await change("Right spot?", "changed");
  await change("Right exercise?", "yes");
  await change("Right note?", "yes");
  await change("Exercise", "pause");
  expectFreshInstruction();
  expect(field("Pause after").value).toBe("");
  expect(field("Right spot?").value).toBe("changed");
  expect(field("Right exercise?").value).toBe("");
  expect(field("Right note?").value).toBe("");
  await change("Pause after", "1");
  await change("Retry instruction", "Leave a beat after ‘decision’.");
  await change("What should improve?", "Separate the decision from the timing.");
  expect(host.querySelector('[aria-label="Speech and pauses"]')).toBeTruthy();
  vi.mocked(startPaceMic).mockImplementation(async (_onRead, _config, _onPitch, onSamples, capture) => {
    expect(capture).toMatchObject({ channelCount: 1, echoCancellation: true, noiseSuppression: false, autoGainControl: false });
    const rate = 12000;
    const window = Float32Array.from({ length: 3 * rate }, (_, i) =>
      i >= rate && i < rate * 1.22 ? 0 : 0.2 * Math.sin(2 * Math.PI * 200 * i / rate));
    for (let start = 0; start < window.length; start += 120) {
      onSamples?.(window.subarray(start, start + 120), rate);
    }
    return { meter: new InstantMeter(), voiceLike: () => 1, stop: vi.fn() };
  });
  const recentPauseLevel = () => parseFloat((host.querySelector('[role="img"][aria-label="Speech and pauses"]')
    ?.lastElementChild as HTMLElement).style.height);
  await press("Try with microphone");
  expect(recentPauseLevel()).toBeCloseTo(37.5);
  await press("Stop preview");
  await change("Target", "shorten");
  expectFreshInstruction();
  await change("Retry instruction", "Keep ‘decision’ and ‘lands’ together.");
  await change("What should improve?", "Make the decision sound connected.");
  await change("Pause after", "2");
  expectFreshInstruction();
  expect(field("Words to practice").value).toBe("decision lands today.");
  const freshInstruction = "Say ‘today’ almost as soon as ‘lands’ ends.";
  await change("Retry instruction", freshInstruction);
  await change("What should improve?", "Keep the timing connected to the decision.");
  await press("Try with microphone");
  expect(recentPauseLevel()).toBeCloseTo(62.5);
  await press("Stop preview");
  await press("Generate audio preview");
  expect(calls.at(-1)?.json).toMatchObject({
    action: "preview_example", review_id: "r",
    exercise: { tool: "pause", direction: "shorten", pause_after: 2, line: "decision lands today.", instruction: freshInstruction },
  });
  const expectedAudio = "data:audio/wav;base64," + media.audio;
  expect(host.querySelector('audio[aria-label="Feedforward example"]')?.getAttribute("src")).toBe(expectedAudio);
  await change("Right exercise?", "changed");
  await change("Right note?", "changed");
  const checkWholeRecording = host.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  await act(async () => checkWholeRecording.click());
  await press("Accept in Library");
  expect(calls.at(-2)?.json).toMatchObject({
    action: "approve", review_id: "r", version: 1, delivery: coachDelivery,
    stamps: { spot: "changed", exercise: "changed", note: "changed" }, coverage_fingerprint: "review-set",
    intervention: { decision: "approve", example: media, exercise: { pause_after: 2, instruction: freshInstruction } },
  });
  expect(host.textContent).toContain("Accepted in Library");
  detail.matched_feedback.targets = { pause: { reference: 11 / 150 + 0.25, tolerance: 0.20 } };
  await act(async () => root.render(null));
  await act(async () => root.render(<TrainingPanel />));
  await settle();
  await press("Library");
  await clickTake();
  expect(host.textContent).toContain("The last two words run together.");
  expect(field("Wording").value).toBe("Let’s decide today.");
  expect(field("Delivery guidance").value).toBe(coachDelivery);
  expect(field("Retry instruction").value).toBe(freshInstruction);
  expect(field("Right note?").value).toBe("changed");
  expect(host.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(true);
  expect(host.querySelector("audio")?.getAttribute("src")).toContain("/take.wav");
  await press("Try with microphone");
  expect(recentPauseLevel()).toBeCloseTo(31.25);
  await press("Stop preview");
  vi.mocked(startPaceMic).mockReset();
  await press("Load saved example");
  expect(calls.at(-1)?.json).toMatchObject({ action: "read_example", review_id: "r", version: 1 });
  expect(host.querySelector('audio[aria-label="Feedforward example"]')?.getAttribute("src")).toBe(expectedAudio);
});
