// @vitest-environment jsdom
/*
STORY    An allowlisted person opens the voice chat and reads the enrollment sentences.
OUTCOME
  O1  All 6 enrollment sentences are on the screen, and the intro stays the existing line.
  O2  After a take, the person can play their own recording and the generated line, and the next sentence is on the screen.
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

  it("plays the take and the generated line side by side", async () => {
    vi.stubGlobal("navigator", {
      mediaDevices: {
        getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }),
      },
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
    let sessions = 0;
    vi.stubGlobal("fetch", async (url: string) => {
      if (String(url).includes("/recordings")) {
        return { ok: true, json: async () => ({ job_id: "job-1" }) };
      }
      if (String(url).includes("/jobs/")) {
        return {
          json: async () => ({
            status: "done",
            result_json: { clip_path: "voice/clip.mp3" },
          }),
        };
      }
      sessions += 1;
      return {
        json: async () => ({
          has_consent: true,
          has_voice: true,
          sentence: {
            id: sessions > 1 ? "ws_02" : "ws_01",
            text: sessions > 1
              ? "Please send the updated figures before Friday."
              : "Our customer analysis shows a different strategy.",
          },
          copy: { segment_you: "You", segment_sentence: "Your sentence, fixed" },
          session_id: "session-1",
        }),
      };
    });
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => { root.render(<VoiceChat />); });
    const button = host.querySelector('button[aria-label="Start recording"]');
    await act(async () => { (button as HTMLButtonElement | null)?.click(); });
    await act(async () => {
      (host.querySelector('button[aria-label="Stop recording"]') as HTMLButtonElement | null)?.click();
    });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
    const players = [...host.querySelectorAll("audio")].map((node) => node.getAttribute("src"));
    expect(players).toEqual([
      "/api/v2/voice/jobs/job-1/take",
      "/api/v2/voice/jobs/job-1/clip",
    ]);
    expect(host.textContent).toContain("You");
    expect(host.textContent).toContain("Your sentence, fixed");
    expect(host.textContent).toContain("Please send the updated figures before Friday.");
  });
});
