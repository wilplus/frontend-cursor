// @vitest-environment jsdom
/*
STORY    An allowlisted person opens the voice chat and reads the enrollment sentences.
OUTCOME  All 6 enrollment sentences are on the screen, and the intro stays the existing line.
STORY    A take is stored and the worker finishes the clip.
OUTCOME  The chat keeps reading the job and shows the clip when the job is done.
*/
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import VoiceChat from "./VoiceChat";

const LINES = [
  "Hello, I'm recording a few sentences so the app can learn my voice.",
  "Every morning I check my email, plan the day, and decide which tasks matter most.",
  "Last week our team met to talk about the budget, the timeline, and the next steps for the project.",
  "When I travel for work, I usually take the train, because I can read and prepare on the way.",
  "I think clear communication is important, especially when people work in different countries.",
  "Thank you for listening. I'm ready to start practising now.",
];

afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ""; });

describe("the voice chat", () => {
  it("shows all 6 enrollment sentences on one screen", async () => {
    vi.stubGlobal("fetch", async () => ({
      json: async () => ({
        has_consent: true,
        has_voice: false,
        enrollment_count: 0,
        enrollment: LINES.map((text, index) => ({ id: `en_0${index + 1}`, text })),
        copy: {
          app_name: "WillpowerLab",
          privacy: "Privacy",
          enrollment_intro: "Read these 6 sentences so we can learn your voice.",
        },
        session_id: "session-1",
      }),
    }));
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => { root.render(<VoiceChat />); });
    for (const line of LINES) expect(host.textContent).toContain(line);
    expect(host.textContent).toContain("Read these 6 sentences so we can learn your voice.");
  });

  it("shows the clip when the job finishes", async () => {
    let reads = 0;
    vi.stubGlobal("fetch", async (input: RequestInfo) => {
      const url = String(input);
      if (url.endsWith("/session")) {
        return {
          json: async () => ({
            has_consent: true,
            has_voice: true,
            sentence: { id: "ws_01", text: "Our customer analysis shows a different strategy." },
            copy: { alignment_failed: "We couldn't follow that take. Try a little more slowly." },
            session_id: "session-1",
          }),
        };
      }
      if (url.endsWith("/recordings")) {
        return { ok: true, status: 201, json: async () => ({ job_id: "job-1" }) };
      }
      reads += 1;
      if (reads < 2) {
        return { json: async () => ({ status: "running", progress_json: ["Matching the sentence"] }) };
      }
      return {
        json: async () => ({
          status: "done",
          result_json: { clip_path: "voice/clip.mp3", segments: [] },
        }),
      };
    });
    const track = { stop() {} };
    vi.stubGlobal("navigator", {
      mediaDevices: { getUserMedia: async () => ({ getTracks: () => [track] }) },
    });
    class FakeRecorder {
      static isTypeSupported() { return true; }
      mimeType = "audio/webm";
      stream = { getTracks: () => [track] };
      ondataavailable: ((event: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() {
        this.ondataavailable?.({ data: new Blob(["take"]) });
      }
      stop() {
        this.onstop?.();
      }
    }
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    vi.stubGlobal("AudioContext", class {
      createMediaStreamSource() { return { connect() {} }; }
      createAnalyser() { return { fftSize: 512, getByteTimeDomainData() {} }; }
      close() { return Promise.resolve(); }
    });
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => { root.render(<VoiceChat />); });
    const button = host.querySelector("button");
    await act(async () => { button?.click(); });
    await act(async () => { button?.click(); });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 1200)); });
    const audio = host.querySelector("audio");
    expect(audio?.getAttribute("src")).toBe("/api/v2/voice/jobs/job-1/clip");
  });
});
