// @vitest-environment jsdom
/*
STORY    As a speaker, after a Take I pick a moment, read Will's line and try it again.
OUTCOME  O1  The moments show as rows in the order the backend gives, with Practice on coachable passages.
         O2  Practice shows the moment as my bubble and Will's line, with "Try this line again".
         O3  No number, score or cause reaches the screen.
         O4  Playback respects a short reviewed fragment even between browser time updates.
         O5  A comparable steady example plays on its own without triggering coaching.
PROVES   O1 -> "lists the moments with their words and Practice"
         O2 -> "practice answers with Will's line and the try button"
         O3 -> "shows no number on screen"
         O4 -> "plays just the reviewed range even after buffering"
         O5 -> "plays a paired passage without overlapping the original or starting coaching"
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

it("plays just the reviewed range even after buffering"
         O5 -> "plays a paired passage without overlapping the original or starting coaching", async () => {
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
  host.querySelector<HTMLButtonElement>('button[aria-label="Play"]')!.click();
  expect(audio.currentTime).toBe(1.67);
  audio.onplaying();
  audio.currentTime = 1.77;
  vi.advanceTimersByTime(200);
  expect(audio.pause).not.toHaveBeenCalled();
  audio.currentTime = 1.87;
  vi.advanceTimersByTime(100);
  expect(audio.pause).toHaveBeenCalledOnce();
});

it("shows no number on screen", async () => {
  await open();
  expect(host.textContent).not.toMatch(/\d/);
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
  buttons[0].click();
  buttons.find(b => b.textContent === PRACTICE_COPY.example)!.click();
  expect(players[0].pause).toHaveBeenCalledOnce();
  expect(players[1].currentTime).toBe(9.25);
  expect(api.practise).not.toHaveBeenCalled();
});
