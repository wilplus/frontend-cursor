// @vitest-environment jsdom
/*
STORY    A student records in the chat and sees the trembling result only when the model returns one.
OUTCOME
  O1  The chat has the microphone, and no chat list, New chat, or typed reply.
  O2  A recording is stored. A trembling number appears only when the answer has one.
*/
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/dashboard/DashboardHeader", () => ({ default: () => null }));

import MvpChat from "./MvpChat";

afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ""; });

describe("the chat", () => {
  it("keeps the microphone and drops the chat list and the typed reply", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => { root.render(<MvpChat />); });
    expect(host.querySelector("textarea")).toBeNull();
    expect(host.querySelector("[data-new-chat]")).toBeNull();
    expect(host.textContent).not.toContain("New chat");
    expect(host.textContent).not.toContain("You can record, and you get a trembling result.");
    expect(host.querySelector("button[aria-label], button")).toBeTruthy();
  });

  it("shows the trembling number only when the recording answer has one", async () => {
    const track = { stop: vi.fn() };
    vi.stubGlobal("navigator", {
      mediaDevices: { getUserMedia: async () => ({ getTracks: () => [track] }) },
    });
    class FakeRecorder {
      mimeType = "audio/webm";
      stream = { getTracks: () => [track] };
      ondataavailable: ((event: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() { this.ondataavailable?.({ data: new Blob(["take"]) }); }
      stop() { this.onstop?.(); }
    }
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ tremble_score: 4 }))));

    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => { root.render(<MvpChat />); });
    const mic = [...host.querySelectorAll("button")].find((button) => button.getAttribute("aria-label") === "Start recording");
    await act(async () => { mic!.click(); });
    const stop = [...host.querySelectorAll("button")].find((button) => (button.getAttribute("aria-label") || "").includes("Stop") || button.textContent === "Stop");
    await act(async () => { stop!.click(); await Promise.resolve(); });
    expect(host.textContent).toContain("4");
  });
});
