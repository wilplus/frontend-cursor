// @vitest-environment jsdom
/*
STORY    As the founder, I want the AI page to walk Trembling?, Fragment and Label, so that I can mark the slice and its label.
OUTCOME
  O1  Yes opens Fragment on the clip, and the handles keep the gap.
  O2  Confirm fragment opens Label, with searching chosen.
PROVES   O1 -> "yes opens the fragment and a handle cannot cross the other"
         O2 -> "confirm fragment opens the label"
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AiMomentReview from "./AiMomentReview";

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
    const chosen = container.querySelector("[aria-pressed='true']");
    expect(chosen?.textContent).toBe("searching");
  });
});
