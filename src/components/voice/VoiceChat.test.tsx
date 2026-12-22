// @vitest-environment jsdom
/*
STORY    A signed-in person opens the voice chat, reads the enrollment sentences, then climbs the ladder one sentence at a time.
OUTCOME
  O1  All 6 enrollment sentences are on the screen, and the intro stays the existing line.
  O2  After a take, the person plays their own recording and the generated line, sees the coach's words, and the next sentence is on the screen.
  O3  The chats are listed on the left, and a new chat starts from the person's place on the ladder.
*/
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push() {}, replace() {}, refresh() {} }),
  usePathname: () => "/chat",
}));

import VoiceChat from "./VoiceChat";

const LINES = [
  "Hello, I'm recording a few sentences so the app can learn my voice.",
  "Every morning I check my email, plan the day, and decide which tasks matter most.",
  "Last week our team met to talk about the budget, the timeline, and the next steps for the project.",
  "When I travel for work, I usually take the train, because I can read and prepare on the way.",
  "I think clear communication is important, especially when people work in different countries.",
  "Thank you for listening. I'm ready to start practising now.",
];
const COPY = {
  app_name: "WillpowerLab",
  progress: "Sentence {n} of {total}",
  enrollment_intro: "Read these 6 sentences so we can learn your voice.",
  segment_you: "You",
  segment_sentence: "Your sentence, fixed",
  found: "Found one thing to work on: \"{word}\"",
};
const FIRST = { id: "ws_01", text: "Our customer analysis shows a different strategy." };
const SECOND = { id: "ws_02", text: "Please send the updated figures before Friday." };

type Reply = Record<string, unknown>;
type Seen = { url: string; body?: unknown };

function serve(routes: (url: string, body: unknown) => Reply | undefined, seen: Seen[] = []) {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : init?.body;
    seen.push({ url: String(url), body });
    const reply = routes(String(url), body) || {};
    return { ok: true, json: async () => reply };
  });
  return seen;
}

function stubMicrophone() {
  vi.stubGlobal("navigator", {
    mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) },
  });
  vi.stubGlobal("AudioContext", class {
    createMediaStreamSource() { return { connect() {} }; }
    createAnalyser() { return { fftSize: 512, getByteTimeDomainData() {} }; }
    close() { return Promise.resolve(); }
  });
  vi.stubGlobal("MediaRecorder", class {
    static isTypeSupported() { return true; }
    mimeType = "audio/webm";
    stream = { getTracks: () => [{ stop() {} }] };
    ondataavailable: ((event: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start() { this.ondataavailable?.({ data: new Blob(["take"]) }); }
    stop() { this.onstop?.(); }
  });
}

async function mount() {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => { root.render(<VoiceChat />); });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 10)); });
  return host;
}

async function click(host: HTMLElement, selector: string) {
  await act(async () => { (host.querySelector(selector) as HTMLButtonElement | null)?.click(); });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)); });
}

afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ""; });

describe("the voice chat", () => {
  it("shows all 6 enrollment sentences on one screen", async () => {
    serve((url) => {
      if (url.endsWith("/session")) {
        return {
          has_consent: true,
          has_voice: false,
          enrollment_count: 0,
          enrollment: LINES.map((text, index) => ({ id: `en_0${index + 1}`, text })),
          copy: COPY,
          session_id: "session-1",
        };
      }
      return undefined;
    });
    const host = await mount();
    for (const line of LINES) expect(host.textContent).toContain(line);
    expect(host.textContent).toContain("Read these 6 sentences so we can learn your voice.");
    expect(host.textContent).toContain("Sentence 1 of 6");
  });

  it("plays the take and the generated line, says what to fix, and opens the next sentence", async () => {
    stubMicrophone();
    let done = false;
    serve((url) => {
      if (url.endsWith("/recordings")) return { job_id: "job-1" };
      if (url.includes("/jobs/")) {
        done = true;
        return { status: "done", result_json: { clip_path: "voice/clip.mp3" } };
      }
      if (url.endsWith("/session")) {
        return {
          has_consent: true,
          has_voice: true,
          sentence: done ? SECOND : FIRST,
          progress: { n: done ? 2 : 1, total: 30 },
          copy: COPY,
          session_id: "session-1",
        };
      }
      if (url.includes("/chats/")) {
        return {
          turns: done ? [{
            recording_id: "rec-1",
            sentence: FIRST.text,
            job_id: "job-1",
            status: "done",
            pattern: "final_fall",
            word: "strategy",
            say: "Let your voice go down at the end, on strategy.",
            take_url: "/api/v2/voice/jobs/job-1/take",
            clip_url: "/api/v2/voice/jobs/job-1/clip",
          }] : [],
        };
      }
      return undefined;
    });
    const host = await mount();
    expect(host.textContent).toContain(FIRST.text);
    await click(host, 'button[aria-label="Start recording"]');
    await click(host, 'button[aria-label="Stop recording"]');
    const players = [...host.querySelectorAll("audio")].map((node) => node.getAttribute("src"));
    expect(players).toEqual([
      "/api/v2/voice/jobs/job-1/take",
      "/api/v2/voice/jobs/job-1/clip",
    ]);
    expect(host.textContent).toContain("Found one thing to work on: \"strategy\"");
    expect(host.textContent).toContain("Let your voice go down at the end, on strategy.");
    expect(host.textContent).toContain(SECOND.text);
    expect(host.textContent).toContain("Sentence 2 of 30");
  });

  it("lists the chats on the left and starts a new one", async () => {
    const seen = serve((url) => {
      if (url.endsWith("/voice/chats")) {
        return { chats: [{ id: "session-1", title: SECOND.text, progress: { n: 2, total: 30 } }] };
      }
      if (url.endsWith("/session")) {
        return { has_consent: true, has_voice: true, sentence: SECOND, copy: COPY, session_id: "session-1" };
      }
      return undefined;
    });
    const host = await mount();
    expect(host.querySelector("aside")?.textContent).toContain(SECOND.text);
    await click(host, 'button[aria-label="New chat"]');
    const opened = seen.filter((call) => call.url.endsWith("/session")).map((call) => call.body);
    expect(opened).toContainEqual({ new: true });
  });
});
