// @vitest-environment jsdom
/*
STORY    An iPhone speaker reviews an exact Take moment and records one retry in the same chat.
OUTCOME
  O1 The original stops at the selected boundary and leads to the served feedback.
  O2 A retry keeps its audio and identity until the chat confirms the save.
  O3 A read-only moment or withdrawn practice permission never opens a microphone.
  O4 The transcript and original return to the same practice cue.
PROVES   O1 -> plays the selected slice then shows its feedback
         O2 -> keeps one attempt on a failed save and records the exact source
         O3 -> keeps read-only and consent-withdrawn review available without recording,
               checks a cached moment again before opening the microphone
         O4 -> returns from the transcript to the optional original and back to the practice cue
*/
import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { DualCaptureState } from "@/hooks/useDualCaptureMic";
import { AppRequest } from "@/components/pwa/NativeAppMarker";
import { readPractiseOffered } from "@/services/api/consentChoices";
import { transcribeChatAnswer } from "@/services/api/willQuestion";
import { keepChatReplyAudio } from "@/lib/willab/voiceNoteOutbox";
import IPhoneMomentHost, { hearMomentTry, IPhoneMomentEntry, type IPhoneMoment, type SaveMomentTry } from "./IPhoneMomentHost";

const audioBlob = new Blob(["my recording"], { type: "audio/mp4" });
const micStarted = vi.fn();
const recheck = vi.hoisted(() => vi.fn());
vi.mock("@/services/api/coachMoment", () => ({ fetchCoachMoment: recheck }));
vi.mock("@/hooks/useTakeMic", () => ({
  useTakeMic() {
    const [state, set] = useState<DualCaptureState>({ status: "idle" });
    return { state, start: async () => { micStarted(); set({ status: "recording", partialText: "" }); },
      stop: async () => set({ status: "stopped", audioBlob, durationSec: 2.4, finalText: "" }),
      cancel: () => set({ status: "idle" }), getAudioStartedAt: () => 1, getPausedMs: () => 0 };
  },
}));
vi.mock("@/services/api/consentChoices", () => ({ readPractiseOffered: vi.fn(async () => true) }));
vi.mock("@/services/api/willQuestion", () => ({ transcribeChatAnswer: vi.fn() }));
vi.mock("@/lib/willab/voiceNoteOutbox", () => ({ noteKey: () => "attempt-id", keepChatReplyAudio: vi.fn(async () => true) }));
vi.mock("./ChatTakeRecording", () => ({ useInChatMomentQuote: () => "My exact sentence." }));
const reference = { arc_id: "arc", take_session_id: "take", snippet_id: "second", practise: true };
const moment: IPhoneMoment = { reference, quote: "My exact sentence.", feedback: "The pause made the last word clear.",
  cue: "Pause before the last word.", replyId: "cue-id",
  clip: { src: "https://example.test/take.m4a", startOffsetMs: 7800, durationMs: 2100, takeIndex: 2, practiceId: null } };
let root: Root;
let container: HTMLDivElement;
function mount(entry: IPhoneMoment, save: SaveMomentTry = async () => true, children?: ReactNode) {
  return act(async () => root.render(<AppRequest.Provider value>
    <IPhoneMomentHost scope="speaker:chat" held={false} onSave={save}>
      {children ?? <IPhoneMomentEntry moment={entry} />}
    </IPhoneMomentHost>
  </AppRequest.Provider>));
}
function button(label: string) {
  return [...document.querySelectorAll("button")].find(el => el.textContent === label);
}
async function tap(label: string) {
  const el = button(label);
  expect(el, label).toBeTruthy();
  await act(async () => el!.click());
}
beforeEach(() => {
  recheck.mockReset().mockResolvedValue(moment.clip);
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.clearAllMocks();
  vi.mocked(readPractiseOffered).mockResolvedValue(true);
  const media = HTMLMediaElement.prototype;
  vi.spyOn(media, "play").mockImplementation(async function(this: HTMLMediaElement) { this.dispatchEvent(new Event("playing")); });
  vi.spyOn(media, "pause").mockImplementation(() => {});
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: vi.fn(() => "blob:attempt") });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); });

it("plays the selected slice then shows its feedback", async () => {
  await mount(moment); await tap("Review moment");
  expect(document.querySelector("dialog")?.textContent).toContain("0:07–0:10");
  await tap("Play moment");
  const player = document.querySelector("audio")!;
  expect(player.currentTime).toBe(7.8);
  await act(async () => { player.currentTime = 9.91; player.dispatchEvent(new Event("timeupdate")); });
  expect(document.querySelector("h1")?.textContent).toBe("Your feedback");
  expect(document.querySelector("dialog")?.textContent).toContain(moment.feedback);
  expect(document.querySelector("audio")).toBeNull();
  await tap("Practise this moment");
  expect(micStarted).not.toHaveBeenCalled();
  expect(button("Record attempt")).toBeTruthy();
});

it("checks a cached moment again before opening the microphone", async () => {
  await mount({ ...moment, start: "prepare" });
  await tap("Practise this moment");
  recheck.mockResolvedValue({ ...moment.clip, listenOnly: true });
  await tap("Record attempt");
  expect(micStarted).not.toHaveBeenCalled();
  expect(document.querySelector("h1")?.textContent).toBe("Hear this moment");
  expect(button("Record attempt")).toBeUndefined();
});

it("keeps one attempt on a failed save and records the exact source", async () => {
  const save = vi.fn<SaveMomentTry>().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  await mount({ ...moment, start: "prepare" }, save);
  await tap("Practise this moment"); await tap("Record attempt"); await tap("Stop recording");
  expect(save).not.toHaveBeenCalled();
  await tap("Play attempt");
  await act(async () => { document.querySelector("audio")!.dispatchEvent(new Event("ended")); });
  expect(document.querySelector("dialog")?.textContent).toContain("couldn’t be saved");
  expect(button("Back to Take")).toBeUndefined();
  await tap("Try again");
  const [source, attempt] = save.mock.calls[0];
  expect(save.mock.calls[1]).toEqual([source, attempt]);
  expect(source.reference).toEqual(reference); expect(attempt.audio).toBe(audioBlob);
  expect(attempt.durationMs).toBe(2400);
  expect(document.querySelector("h1")?.textContent).toBe("Practice complete");
  vi.mocked(transcribeChatAnswer).mockResolvedValue({ text: "My exact sentence.", receipt: "signed", durationMs: 2400 });
  expect(await hearMomentTry(source, attempt, "owner", () => true)).toMatchObject({ receipt: "signed", audio: audioBlob });
  expect(transcribeChatAnswer).toHaveBeenCalledWith(audioBlob, 2400, { arcId: "arc", takeId: "take" },
    { turnId: "attempt-id", projectId: "arc", snippetId: "second", practiceReplyId: "cue-id" });
  expect(await hearMomentTry(source, attempt, "owner", () => false)).toBeNull();
  expect(keepChatReplyAudio).toHaveBeenCalledTimes(1);
  await tap("Back to Take");
  expect(document.querySelector("dialog")).toBeNull();
});

it("returns from the transcript to the optional original and back to the practice cue", async () => {
  await mount({ ...moment, start: "prepare" });
  await tap("Practise this moment");
  async function choose(label: string) {
    const select = document.querySelector("select")!;
    select.value = [...select.options].find(item => item.text === label)!.value;
    await act(async () => select.dispatchEvent(new Event("change", { bubbles: true })));
  }
  await choose("Replay original"); await choose("Clip transcript"); await tap("Back");
  expect(document.querySelector("h1")?.textContent).toBe("Hear this moment");
  await tap("Back");
  expect(document.querySelector("h1")?.textContent).toBe(moment.cue);
  expect(micStarted).not.toHaveBeenCalled();
});

it.each([false, true])("keeps read-only and consent-withdrawn review available without recording (%s)", async readOnly => {
  vi.mocked(readPractiseOffered).mockResolvedValue(readOnly);
  await mount({ ...moment, reference: { ...reference, practise: !readOnly } }); await tap("Review moment");
  const select = document.querySelector("select")!;
  await act(async () => { select.value = "0"; select.dispatchEvent(new Event("change", { bubbles: true })); });
  expect(document.querySelector("h1")?.textContent).toBe("Your feedback");
  expect(button("Practise this moment")).toBeUndefined();
  expect(button("Back to Take")).toBeTruthy();
  expect(micStarted).not.toHaveBeenCalled();
});
