// @vitest-environment jsdom
/*
STORY    As a speaker, after a Take I pick a moment, read Will's line and try it again.
OUTCOME  O1  The moments show as rows in the order the backend gives, with Practice on coachable passages.
         O2  Practice shows the moment as my bubble and Will's line, with Practice.
         O3  No number, score or cause reaches the screen.
         O4  Playback respects a short reviewed fragment even between browser time updates.
         O5  Repeating uses the latest instruction and preserves the earlier exchange.
         O6  A failed upload can be retried for just one phrase.
         O7  I can skip ahead or abandon recording without submitting.
         O8  Identical words highlight the right comment while the moment plays.
         O9  A fresh audio link restores playback without losing my place or inventing a quote.
         O10  A comparable steady example plays on its own without triggering coaching.
         O11  Next moment moves past listening examples.
         O12  A private exclusion made after opening prevents stale playback and retries.
PROVES   O1 -> "lists the moments with their words and Practice"
         O2 -> "practice answers with Will's line and the try button"
         O3 -> "shows no number on screen"
         O4 -> "plays just the reviewed range even after buffering"
         O5 -> "keeps earlier attempts, reuses the latest instruction and returns to the same moment"
         O6 -> "retries the same failed fragment without marking a whole moment practiced"
         O7 -> "allows skipping an unrecorded moment and discards an abandoned recording"
         O8 -> "highlights the second occurrence by playback time and clears it on pause"
         O9 -> "recovers audio for an unaligned comment without reopening the moment"
         O10 -> "plays a paired passage without overlapping the original or starting coaching"
         O11 -> "skips listening examples when moving to the next moment"
         O12 -> "drops a withdrawn example before playback", "returns to listening after a withdrawn retry", "withholds the microphone on a failed check", "withdraws a cached whole moment when only a phrase remains", "checks again after recording before sending"
*/
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import PracticeMoments, { PRACTICE_COPY } from "./PracticeMoments";

const api = vi.hoisted(() => ({ moments: vi.fn(), practise: vi.fn(), send: vi.fn() }));
vi.mock("@/services/api/practice", () => ({
  TRY_MAX_MS: 30_000,
  fetchPracticeMoments: api.moments,
  practiseMoment: api.practise,
  sendTry: api.send,
}));

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  api.send.mockReset();
  api.moments.mockResolvedValue({
    playbackUrl: null,
    moments: [
      { id: "m2", startMs: 4000, endMs: 6000, words: "slowly" },
      { id: "m1", startMs: 1000, endMs: 3000, words: "growth came" },
    ],
  });
  api.practise.mockResolvedValue({ line: "Start with 'growth'.", turn: "opaque-token" });
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function open() {
  await act(async () => { root.render(<PracticeMoments takeId="take-1" />); });
}

it("lists the moments with their words and Practice", async () => {
  await open();
  const rows = [...host.querySelectorAll("li")].map((row) => row.textContent);
  expect(rows).toEqual([`slowly${PRACTICE_COPY.practice}`, `growth came${PRACTICE_COPY.practice}`]);
});

it("practice answers with Will's line and the try button", async () => {
  await open();
  const buttons = [...host.querySelectorAll("button")].filter((button) => button.textContent === PRACTICE_COPY.practice);
  await act(async () => { buttons[1].click(); });
  expect(api.practise).toHaveBeenCalledWith("take-1", "m1");
  expect(host.textContent).toContain("Start with 'growth'.");
  expect(host.textContent).toContain(PRACTICE_COPY.again);
  expect(host.textContent).not.toContain("opaque-token");
});

it("plays just the reviewed range even after buffering", async () => {
  vi.useFakeTimers();
  const audio = {
    currentTime: 0, paused: false, onplaying: () => {},
    play: vi.fn().mockResolvedValue(undefined), pause: vi.fn(),
  };
  vi.stubGlobal("Audio", class { constructor() { return audio; } });
  api.moments.mockResolvedValue({
    playbackUrl: "https://audio.example/take",
    moments: [{ id: "m1", startMs: 1670, endMs: 1870, words: "came" }],
  });
  await open();
  act(() => host.querySelector<HTMLButtonElement>('button[aria-label="Play came"]')!.click());
  expect(audio.currentTime).toBe(1.67);
  act(() => audio.onplaying());
  audio.currentTime = 1.77;
  act(() => vi.advanceTimersByTime(200));
  expect(audio.pause).not.toHaveBeenCalled();
  audio.currentTime = 1.87;
  act(() => vi.advanceTimersByTime(100));
  expect(audio.pause).toHaveBeenCalledOnce();
});

it("shows no number on screen", async () => {
  await open();
  expect(host.textContent).not.toMatch(/\d/);
});


const press = async (label: string) => {
  // A real recording has a nonzero duration even on a fast test runner.
  if (label === "Stop") vi.setSystemTime(Date.now() + 1200);
  const button = [...host.querySelectorAll("button")].find(b => b.textContent === label || b.getAttribute("aria-label") === label);
  expect(button, label).toBeDefined();
  await act(async () => button!.click());
};

function microphone() {
  vi.useFakeTimers({ toFake: ["Date"] });
  const stop = vi.fn();
  const next = vi.fn(() => "blob:sample");
  const release = vi.fn();
  vi.stubGlobal("URL", class extends URL { static createObjectURL = next; static revokeObjectURL = release; });
  vi.stubGlobal("navigator", { ...navigator, mediaDevices: {
    getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] }),
  } });
  vi.stubGlobal("MediaRecorder", class {
    state = "inactive";
    ondataavailable?: (event: { data: Blob }) => void;
    onstop?: () => void;
    start() { this.state = "recording"; }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["hello"]) });
      this.onstop?.();
    }
  });
  return { stop, next, release };
}

function withPhrases() {
  api.practise.mockResolvedValue({
    turn: "signed", line: "Pause here.",
    spans: [{ startMs: 4000, endMs: 4500, text: "slowly" }, { startMs: 4800, endMs: 5600, text: "slowly" }],
    fragments: [
      { id: "p", startMs: 4000, endMs: 4500, words: "slowly", line: "Pause here." },
      { id: "q", startMs: 4800, endMs: 5600, words: "slowly", line: "Finish the phrase." },
    ],
  });
}

it("keeps earlier attempts, reuses the latest instruction and returns to the same moment", async () => {
  const mic = microphone();
  withPhrases();
  api.send.mockResolvedValueOnce({ heard: "a different line", turn: "again", line: "You left the gap." })
    .mockResolvedValueOnce({ heard: "another version", turn: "last", line: "You found the line." });
  await open();
  await press("Practice");
  expect(host.querySelectorAll("[data-practice-phrase]")).toHaveLength(2);
  expect(host.textContent).toContain("Finish the phrase.");
  await press("Practice");
  expect(host.textContent).toContain("slowly slowly");
  await press("Stop");
  expect(mic.stop).toHaveBeenCalled();
  expect(api.send).toHaveBeenCalledWith("take-1", "m2", expect.any(Blob), expect.any(Number), "signed", undefined);
  expect(host.textContent).toContain("You left the gap.");
  await press("Practice");
  expect(host.textContent).toContain("a different line");
  await press("Stop");
  expect(api.send.mock.calls[1][4]).toBe("again");
  await press("Earlier messages");
  expect(host.textContent).toContain("You left the gap.");
  await press("Next moment");
  expect(api.practise).toHaveBeenLastCalledWith("take-1", "m1");
  await press("All moments");
  expect(host.textContent?.match(/Practiced/g)).toHaveLength(1);
  await press("Practice");
  expect(host.textContent).toContain("You found the line.");
  expect(api.practise).toHaveBeenCalledTimes(2);
  await act(async () => root.render(<PracticeMoments takeId="another" />));
  expect(mic.release).toHaveBeenCalled();
  expect(host.textContent).not.toContain("You found the line.");
});

it("retries the same failed fragment without marking a whole moment practiced", async () => {
  microphone();
  withPhrases();
  api.send.mockResolvedValueOnce(null).mockResolvedValueOnce({ heard: "slowly", turn: "again", line: "You found the line." });
  await open();
  await press("Practice");
  await press("More options for slowly");
  await press("Practice");
  await press("Stop");
  await press("Retry");
  expect(api.send.mock.calls[0][5]).toBe("p");
  expect(api.send.mock.calls[1]).toEqual(api.send.mock.calls[0]);
  await press("All moments");
  expect(host.textContent).not.toContain("Practiced");
});

it("allows skipping an unrecorded moment and discards an abandoned recording", async () => {
  const mic = microphone();
  await open();
  await press("Practice");
  await press("Next moment");
  expect(api.practise).toHaveBeenLastCalledWith("take-1", "m1");
  await press("Practice");
  await act(async () => root.render(null));
  expect(mic.stop).toHaveBeenCalled();
  expect(api.send).not.toHaveBeenCalled();
});


it("highlights the second occurrence by playback time and clears it on pause", async () => {
  vi.useFakeTimers();
  withPhrases();
  api.moments.mockResolvedValue({
    playbackUrl: "https://audio.example/take",
    moments: [{ id: "m2", startMs: 4000, endMs: 6000, words: "slowly slowly" }],
  });
  await open();
  await press("Practice");
  const player = host.querySelector("audio")!;
  const selected = () => host.querySelector('[aria-current="true"]')?.getAttribute("data-practice-phrase");
  expect(selected()).toBeUndefined();
  Object.defineProperty(player, "paused", { value: false, configurable: true });
  player.currentTime = 4;
  act(() => { player.dispatchEvent(new Event("playing")); });
  expect(selected()).toBe("p");
  player.currentTime = 4.81;
  act(() => vi.advanceTimersByTime(810));
  expect(selected()).toBe("q");
  act(() => { player.dispatchEvent(new Event("pause")); });
  expect(selected()).toBeUndefined();
});


it("recovers audio for an unaligned comment without reopening the moment", async () => {
  const comment = "Keep the last word clear. ".repeat(10).trim();
  api.practise.mockResolvedValue({
    turn: "signed", line: comment,
    fragments: [{ id: "q", startMs: 4800, endMs: 5600, words: "", line: comment }],
  });
  await open();
  await press("Practice");
  const clip = () => host.querySelector<HTMLButtonElement>('[aria-label="Play fragment"]')!;
  expect(clip().disabled).toBe(true);
  expect(host.textContent).not.toContain("“");
  expect(document.getElementById(clip().getAttribute("aria-describedby")!)?.textContent).toBe(comment);
  api.moments.mockResolvedValue({ playbackUrl: "https://audio.example/fresh", moments: [] });
  await press("Retry");
  expect(clip().disabled).toBe(false);
  expect(host.textContent).toContain(comment);
  expect(host.textContent).not.toContain("Audio unavailable");
  expect(api.practise).toHaveBeenCalledOnce();
});

it("plays a paired passage without overlapping the original or starting coaching", async () => {
  const players: { currentTime: number; pause: ReturnType<typeof vi.fn> }[] = [];
  vi.stubGlobal("Audio", class {
    currentTime = 0;
    pause = vi.fn();
    play = vi.fn().mockResolvedValue(undefined);
    constructor() { players.push(this); }
  });
  const example = { words: "Our next step", startMs: 9250, endMs: 11000 };
  api.moments.mockResolvedValue({
    playbackUrl: "https://audio.example/take",
    moments: [
      { id: "m1", words: "Our first step", startMs: 0, endMs: 2000, example },
      { id: "m2", ...example, listenOnly: true },
    ],
  });
  await open();
  const buttons = [...host.querySelectorAll("button")];
  expect(buttons.filter(b => b.textContent === PRACTICE_COPY.practice)).toHaveLength(1);
  act(() => buttons[0].click());
  await press(PRACTICE_COPY.example);
  expect(players[0].pause).toHaveBeenCalledOnce();
  expect(players[1].currentTime).toBe(9.25);
  expect(api.practise).not.toHaveBeenCalled();
});

it("skips listening examples when moving to the next moment", async () => {
  api.moments.mockResolvedValue({
    playbackUrl: null,
    moments: [
      { id: "m1", words: "First", startMs: 0, endMs: 2000 },
      { id: "m2", words: "Listen", startMs: 3000, endMs: 5000, listenOnly: true },
      { id: "m3", words: "Last", startMs: 6000, endMs: 9000 },
    ],
  });
  await open();
  await press("Practice");
  await press("Next moment");
  expect(api.practise).toHaveBeenLastCalledWith("take-1", "m3");
  expect(host.textContent).not.toContain("Next moment");
});

it("drops a withdrawn example before playback", async () => {
  const example = { words: "Steady", startMs: 9250, endMs: 11000 };
  const moment = { id: "m1", words: "Original", startMs: 0, endMs: 2000 };
  const playbackUrl = "https://audio.example/take";
  api.moments.mockResolvedValueOnce({ playbackUrl, moments: [{ ...moment, example }] })
    .mockResolvedValueOnce({ playbackUrl, moments: [moment] });
  const play = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("Audio", class { play = play; pause = vi.fn(); });
  await open();
  await press(PRACTICE_COPY.example);
  expect(play).not.toHaveBeenCalled();
  expect(host.textContent).not.toContain(PRACTICE_COPY.example);
  expect(host.textContent).toContain("Original");
  expect(api.practise).not.toHaveBeenCalled();
});

it("withholds the microphone on a failed check", async () => {
  microphone();
  withPhrases();
  await open();
  await press("Practice");
  api.moments.mockRejectedValueOnce(new Error("offline"));
  await press("Practice");
  expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
  expect(host.textContent).toBe("Retry");
  await press("Retry");
  api.moments.mockResolvedValueOnce(null);
  await press("Practice");
  expect(host.textContent).toBe("Retry");
  expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
});

it("withdraws a cached whole moment when only a phrase remains", async () => {
  microphone();
  withPhrases();
  await open();
  await press("Practice");
  const part = { id: "q", startMs: 4800, endMs: 5600, words: "slowly", line: "Finish the phrase." };
  api.moments.mockResolvedValue({ playbackUrl: "https://audio.example/take",
    moments: [{ id: "m2", startMs: 4000, endMs: 6000, words: "slowly slowly",
      fragmentOnly: true, eligibleParts: [part] }] });
  await press("Practice");
  expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
  api.practise.mockResolvedValueOnce({ fragmentOnly: true, turn: "new", fragments: [part], line: part.line });
  await press("Practice");
  expect(host.querySelectorAll("[data-practice-phrase]")).toHaveLength(1);
  expect(host.textContent).not.toContain("Pause here.");
  expect([...host.querySelectorAll("button")].filter(b => b.textContent === "Practice")).toHaveLength(1);
  await press("Practice");
  api.send.mockResolvedValueOnce({ turn: "more", heard: "slowly", line: "Pause." });
  await press("Stop");
  expect(api.send).toHaveBeenCalledWith("take-1", "m2", expect.any(Blob), expect.any(Number), "new", "q");
  expect(host.querySelector("[data-practice-phrase]")?.textContent).toContain("Practice");
});

it("checks again after recording before sending", async () => {
  microphone();
  withPhrases();
  await open();
  await press("Practice");
  await press("Practice");
  api.moments.mockResolvedValueOnce({ playbackUrl: "audio",
    moments: [{ id: "m2", startMs: 4000, endMs: 6000, words: "slowly", listenOnly: true }] });
  await press("Stop");
  expect(api.send).not.toHaveBeenCalled();
  expect(host.textContent).not.toContain("Practice");
  expect(host.textContent).toContain("slowly");
});

it("returns to listening after a withdrawn retry", async () => {
  microphone();
  withPhrases();
  api.send.mockImplementationOnce(async () => {
    api.moments.mockResolvedValueOnce({
      playbackUrl: "https://audio.example/take",
      moments: [{ id: "m2", startMs: 4000, endMs: 6000, words: "slowly", listenOnly: true }],
    });
    return null;
  });
  await open();
  await press("Practice");
  await press("Practice");
  await press("Stop");
  expect(host.textContent).toContain("slowly");
  expect(host.textContent).not.toMatch(/Retry|Practice|Finish the phrase|Skip/);
  expect(api.send).toHaveBeenCalledOnce();
});
