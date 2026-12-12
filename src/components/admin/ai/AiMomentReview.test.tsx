// @vitest-environment jsdom
/*
STORY    As the founder, I want the AI page to walk Trembling?, Fragment, Label and the writer cards, so that I can mark the slice and correct Will's line.
OUTCOME
  O1  The waveform seeks, plays the selected slice, and keeps the handles apart. Yes carries the slice into Fragment.
  O2  Confirm fragment opens Label with four choices and no default.
  O3  Confirm label opens the cards for that cause. Next with no edit keeps no pair. An edit is kept, and the last Next finishes the moment.
PROVES   O1 -> "yes opens the fragment and a handle cannot cross the other"
         O2 -> "confirm fragment opens the label"
         O3 -> "the cards follow the cause and only an edit is kept"
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AiMomentReview from "./AiMomentReview";
import { SAMPLE_WILL, hardWordRephrase, type KeptPair, type ReviewLabel } from "./momentReview";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function click(selector: string) {
  const node = container.querySelector(selector);
  if (!(node instanceof HTMLElement)) throw new Error(`missing ${selector}`);
  act(() => node.click());
}

function clickText(text: string) {
  const node = [...container.querySelectorAll("button")].find((button) => button.textContent?.includes(text));
  if (!node) throw new Error(`missing ${text}`);
  act(() => node.click());
}

describe("the AI review screens", () => {
  it("seeks and plays a dragged fragment at the original recording offset", async () => {
    const node = document.createElement("audio");
    const play = vi.spyOn(node, "play").mockResolvedValue();
    vi.stubGlobal("Audio", class { constructor() { return node; } });
    act(() => root.render(createElement(AiMomentReview, {
      clip: { start: 41, end: 45, url: "https://audio.example/take.mp3" },
    })));
    const track = container.querySelector('[aria-label="Seek"]')?.parentElement;
    if (!track) throw new Error("missing waveform");
    track.getBoundingClientRect = () => new DOMRect(100, 0, 400, 44);
    track.setPointerCapture = vi.fn();
    const pointer = (type: string, clientX: number) => {
      track.dispatchEvent(new PointerEvent(type, { clientX, bubbles: true, isPrimary: true }));
    };
    await act(async () => {
      pointer("pointerdown", 250);
      pointer("pointerup", 250);
    });
    expect(play).toHaveBeenCalledOnce();
    expect(node.currentTime).toBe(42.5);
    click('[aria-label="Pause"]');
    act(() => {
      pointer("pointerdown", 400);
      pointer("pointerup", 205);
    });
    clickText("Yes");
    expect(container.textContent).toContain("0:01.05–0:03.0");
    await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Play"]')?.click(); });
    expect(node.currentTime).toBe(42.05);
    act(() => {
      node.currentTime = 44;
      node.dispatchEvent(new Event("timeupdate"));
    });
    expect(container.querySelector('[aria-label="Play"]')).toBeTruthy();
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("opens the fragment from Yes and keeps the handles apart", () => {
    act(() => root.render(createElement(AiMomentReview, { clip: { start: 41, end: 45 } })));
    expect(container.textContent).toContain("Trembling?");
    expect(container.textContent).not.toContain("Fragment");
    clickText("Yes");
    expect(container.textContent).toContain("Fragment");
    expect(container.textContent).toContain("0:00.0–0:04.0");
    const start = container.querySelector("[data-start]");
    if (!(start instanceof HTMLInputElement)) throw new Error("missing start");
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(start, "4");
      start.dispatchEvent(new Event("input", { bubbles: true }));
      start.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(container.textContent).toContain("0:03.8–0:04.0");
  });

  it("opens the label from Confirm fragment", () => {
    act(() => root.render(createElement(AiMomentReview, { clip: { start: 41, end: 45 } })));
    clickText("Yes");
    click("[data-confirm-fragment]");
    expect(container.textContent).toContain("Label");
    expect(container.textContent).toContain("breath/pause");
    expect(container.textContent).toContain("hard word");
    expect(container.textContent).toContain("searching");
    const chosen = container.querySelector("[aria-pressed='true']");
    expect(container.textContent).toContain("can't tell");
    expect(chosen).toBeNull();
    expect(container.querySelector<HTMLButtonElement>("[data-confirm-label]")?.disabled).toBe(true);
  });

  it("follows the cause and keeps only an edit", () => {
    vi.useFakeTimers();
    const kept: KeptPair[] = [];
    let finished: ReviewLabel | "" = "";
    let pass = 0;
    const open = (cause: string) => {
      pass += 1;
      kept.length = 0;
      finished = "";
      act(() => root.render(createElement(AiMomentReview, {
        key: `${cause}-${pass}`,
        clip: { start: 41, end: 45 },
        onKept: (pairs: KeptPair[]) => { kept.splice(0, kept.length, ...pairs); },
        onLabeled: (label: ReviewLabel) => { finished = label; },
      })));
      clickText("Yes");
      click("[data-confirm-fragment]");
      clickText(cause);
      click("[data-confirm-label]");
    };
    const box = () => {
      const node = container.querySelector("textarea");
      if (!(node instanceof HTMLTextAreaElement)) throw new Error("missing card");
      return node;
    };
    const type = (value: string) => {
      const node = box();
      act(() => {
        const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
        setter?.call(node, value);
        node.dispatchEvent(new Event("input", { bubbles: true }));
      });
    };

    open("breath/pause");
    expect(container.textContent).toContain("Rewrite");
    expect(container.textContent).toContain("They said");
    expect(container.textContent).toContain("Coaching");
    expect(box().value).toBe(SAMPLE_WILL.breathCoaching);
    expect(container.textContent).not.toContain("Edited");
    expect(container.textContent).not.toContain("Confirm rewrite");
    expect(container.textContent).not.toContain("Will says");
    click("[data-next]");
    expect(container.textContent).toContain("Rephrase");
    expect(box().value).toBe(SAMPLE_WILL.breathRephrase);
    type("Last year we doubled the team.");
    act(() => { vi.advanceTimersByTime(400); });
    expect(container.textContent).toContain("Edited");
    click("[data-next]");
    expect(container.textContent).toContain("Praise");
    expect(box().value).toBe(SAMPLE_WILL.breathPraise);
    click("[data-next]");
    expect(finished).toBe("breath/pause");
    expect(kept).toEqual([{ heading: "Rephrase", text: "Last year we doubled the team." }]);

    open("hard word");
    expect(container.textContent).toContain("Easier word");
    expect(box().value).toBe("none");
    click("[data-next]");
    expect(container.textContent).toContain("Coaching");
    expect(box().value).toBe(SAMPLE_WILL.hardCoaching);
    expect(kept).toEqual([]);
    click("[data-next]");
    expect(box().value).toBe(SAMPLE_WILL.hardPraise);
    click("[data-next]");
    expect(finished).toBe("hard word");
    expect(kept).toEqual([]);

    open("hard word");
    type("simpler");
    click("[data-next]");
    expect(container.textContent).toContain("Rephrase");
    expect(box().value).toBe(hardWordRephrase("simpler"));
    click("[data-next]");
    expect(container.textContent).toContain("Coaching");
    expect(box().value).toBe(SAMPLE_WILL.hardCoaching);
    click("[data-next]");
    expect(box().value).toBe(SAMPLE_WILL.hardPraise);
    click("[data-next]");
    expect(kept.map((pair) => pair.heading)).toEqual(["Easier word"]);
    expect(kept[0]?.text).toBe("simpler");

    open("searching");
    expect(container.textContent).toContain("Coaching");
    expect(box().value).toBe(SAMPLE_WILL.searchCoaching);
    click("[data-next]");
    expect(container.textContent).toContain("Rephrase");
    expect(box().value).toBe(SAMPLE_WILL.searchRephrase);
    click("[data-next]");
    expect(container.textContent).toContain("Praise");
    expect(box().value).toBe(SAMPLE_WILL.searchPraise);
    click("[data-next]");
    expect(finished).toBe("searching");
    expect(kept).toEqual([]);
    vi.useRealTimers();
  });
});
