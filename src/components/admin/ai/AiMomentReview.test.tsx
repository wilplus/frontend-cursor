// @vitest-environment jsdom
/*
STORY    As the founder, I want the AI page to walk Trembling?, Fragment, Label and the writer cards, so that I can mark the slice and correct Will's line.
OUTCOME
  O1  Yes opens Fragment on the clip, and the handles keep the gap.
  O2  Confirm fragment opens Label, with searching chosen.
  O3  Confirm label opens the cards for that cause. Next with no edit keeps no pair. An edit is kept, and the last Next finishes the moment.
PROVES   O1 -> "yes opens the fragment and a handle cannot cross the other"
         O2 -> "confirm fragment opens the label"
         O3 -> "the cards follow the cause and only an edit is kept"
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AiMomentReview from "./AiMomentReview";
import { SAMPLE_WILL, hardWordRephrase, type KeptPair, type ReviewLabel, type WriterCard } from "./momentReview";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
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
    expect(container.textContent).toContain("can't tell");
    const chosen = container.querySelector("[aria-pressed='true']");
    expect(chosen?.textContent).toBe("searching");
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

  it("shows a stored draft, and can't tell keeps no card", async () => {
    let finished: ReviewLabel | "" = "";
    const saves: string[] = [];
    act(() => root.render(createElement(AiMomentReview, {
      clip: { start: 1, end: 4 },
      loadDrafts: async (): Promise<WriterCard[]> => [{ kind: "coaching", text: "Take a breath before the stored line." }],
      onCard: async (_card, text, commit) => {
        saves.push(`${commit}:${text}`);
      },
      onLabeled: (label) => { finished = label; },
    })));
    clickText("Yes");
    click("[data-confirm-fragment]");
    clickText("breath/pause");
    await act(async () => {
      click("[data-confirm-label]");
      await Promise.resolve();
    });
    expect(container.textContent).toContain("Take a breath before the stored line.");
    expect(container.textContent).not.toContain(SAMPLE_WILL.breathCoaching);
    click("[data-next]");
    await act(async () => { await Promise.resolve(); });
    expect(finished).toBe("breath/pause");
    expect(saves).toEqual(["true:Take a breath before the stored line."]);

    finished = "";
    act(() => root.render(createElement(AiMomentReview, {
      key: "cant-tell",
      clip: { start: 1, end: 4 },
      onLabeled: (label) => { finished = label; },
    })));
    clickText("Yes");
    click("[data-confirm-fragment]");
    clickText("can't tell");
    click("[data-confirm-label]");
    expect(finished).toBe("can't tell");
    expect(container.textContent).not.toContain("Coaching");
  });
});
