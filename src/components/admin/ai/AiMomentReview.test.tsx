// @vitest-environment jsdom
/*
STORY    As the founder, I want the AI page to walk Trembling?, Fragment, Label and Rewrite, so that I can mark the slice, its cause, and Will's line.
OUTCOME
  O1  Yes opens Fragment on the suggested range, and the handles keep the gap.
  O2  Confirm fragment opens Label, with searching chosen.
  O3  Confirm label opens Rewrite for that cause. Hard word starts at none. A changed line shows Edited, and Confirm rewrite finishes the moment.
PROVES   O1 -> "yes opens the fragment and a handle cannot cross the other"
         O2 -> "confirm fragment opens the label"
         O3 -> "confirm label opens the rewrite for that cause"
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AiMomentReview from "./AiMomentReview";
import type { ReviewLabel } from "./momentReview";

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
    act(() => root.render(createElement(AiMomentReview, {})));
    expect(container.textContent).toContain("Trembling?");
    expect(container.textContent).not.toContain("Fragment");
    clickText("Yes");
    expect(container.textContent).toContain("Fragment");
    expect(container.textContent).toContain("0:01.3–0:04.0");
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
    act(() => root.render(createElement(AiMomentReview, {})));
    clickText("Yes");
    click("[data-confirm-fragment]");
    expect(container.textContent).toContain("Label");
    expect(container.textContent).toContain("breath/pause");
    expect(container.textContent).toContain("hard word");
    expect(container.textContent).toContain("searching");
    const chosen = container.querySelector("[aria-pressed='true']");
    expect(chosen?.textContent).toBe("searching");
  });

  it("opens the rewrite for that cause", () => {
    let finished: ReviewLabel | "" = "";
    act(() => root.render(createElement(AiMomentReview, {
      onLabeled: (cause: ReviewLabel) => { finished = cause; },
    })));
    clickText("Yes");
    click("[data-confirm-fragment]");
    clickText("breath/pause");
    click("[data-confirm-label]");
    expect(container.textContent).toContain("Rewrite");
    expect(container.textContent).toContain("Will writes");
    expect(container.textContent).toContain("breath/pause");
    expect(container.querySelector("textarea")?.value).toBe("");
    expect(container.textContent).not.toContain("Edited");
    expect(finished).toBe("");
    const box = container.querySelector("textarea");
    if (!(box instanceof HTMLTextAreaElement)) throw new Error("missing rewrite");
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
      setter?.call(box, "Last year we doubled the team.");
      box.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(container.textContent).toContain("Edited");
    click("[data-confirm-rewrite]");
    expect(finished).toBe("breath/pause");
  });

  it("starts a hard word at none and a search empty", () => {
    const open = (cause: string) => {
      act(() => root.render(createElement(AiMomentReview, { key: cause })));
      clickText("Yes");
      click("[data-confirm-fragment]");
      clickText(cause);
      click("[data-confirm-label]");
    };
    open("hard word");
    expect(container.textContent).toContain("hard word");
    expect(container.querySelector("textarea")?.value).toBe("none");
    expect(container.textContent).not.toContain("Edited");
    open("searching");
    expect(container.querySelector("textarea")?.value).toBe("");
    expect(container.textContent).toContain("searching");
  });
});
