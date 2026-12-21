// @vitest-environment jsdom
/*
STORY    An allowlisted person opens the voice chat and reads the enrollment sentences.
OUTCOME  All 6 enrollment sentences are on the screen, and the intro stays the existing line.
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
});
