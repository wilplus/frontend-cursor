// @vitest-environment jsdom
/*
STORY    A speaker can tell when their short recording hears sound.
OUTCOME  O1  The meter uses the recording stream and clears when its audio graph pauses.
PROVES   O1 -> meters the recording's own stream and removes stale bars when the microphone graph pauses
*/
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useVoiceNote } from "./useVoiceNote";

it("meters the recording's own stream and removes stale bars when the microphone graph pauses", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.useFakeTimers();
  const stream = { getTracks: () => [{ stop: vi.fn() }] };
  const getUserMedia = vi.fn(async () => stream);
  const media = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
  let sample = 128;
  let state = "running";
  const source = vi.fn(() => ({ connect: vi.fn() }));
  class Meter {
    get state() { return state; }
    resume = async () => {};
    close = async () => {};
    createMediaStreamSource = source;
    createAnalyser() { return { fftSize: 512, getByteTimeDomainData: (data: Uint8Array) => data.fill(sample) }; }
  }
  const record = vi.fn();
  class Recorder {
    static isTypeSupported() { return true; }
    state = "inactive";
    constructor(input: MediaStream) { record(input); }
    start() { this.state = "recording"; }
    stop() { this.state = "inactive"; }
  }
  vi.stubGlobal("AudioContext", Meter);
  vi.stubGlobal("MediaRecorder", Recorder);
  const root = createRoot(document.createElement("div"));
  let note!: ReturnType<typeof useVoiceNote>;
  function Probe() { note = useVoiceNote({ maxSeconds: 30, onDone: async () => {}, metered: true }); return null; }
  try {
    await act(async () => root.render(<Probe/>));
    await act(async () => { await note.start(); });
    expect(record.mock.calls).toEqual([[stream]]);
    expect(source.mock.calls).toEqual([[stream]]);
    await act(async () => vi.advanceTimersByTime(150));
    expect(note.wave.at(-1)?.level).toBe(0);
    sample = 160;
    await act(async () => vi.advanceTimersByTime(150));
    expect(note.wave.at(-1)?.level).toBeGreaterThan(0);
    state = "suspended";
    await act(async () => vi.advanceTimersByTime(150));
    expect(note.wave).toEqual([]);
    expect(note.phase).toBe("recording");
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
    if (media) Object.defineProperty(navigator, "mediaDevices", media);
    else Reflect.deleteProperty(navigator, "mediaDevices");
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
