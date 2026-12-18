// @vitest-environment jsdom
/*
STORY    As an accent coach, I want a page that plays a Slavic-accent take
         and tells me the three steps, so that my student knows what to
         press, what to listen for, and what to say back.
OUTCOME
  O1  /accent shows Listen, Notice the melody, and Say it back, in that
      order, with the spoken line.
  O2  The only clip is the Slavic-accent mp3. The founder's example clips
      are not on this page.
  O3  The page does not claim a filler count.
PROVES   O1 -> "shows the three steps and the line"
         O2 -> "plays the Slavic-accent clip and no other"
         O3 -> "does not claim a filler count"
WHY      If removed: /accent could swap in the native example, add a filler
         claim, or lose the step a coach tells a student to do.
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AccentDrill from "./AccentDrill";
import { ACCENT_CLIP_SRC, ACCENT_COPY } from "./accentCopy";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

function render() {
  act(() => {
    root.render(createElement(AccentDrill));
  });
}

describe("/accent", () => {
  it("shows the three steps and the line", () => {
    render();
    const titles = [...container.querySelectorAll("h2")].map((el) => el.textContent);
    expect(titles).toEqual([
      ACCENT_COPY.listen.title,
      ACCENT_COPY.notice.title,
      ACCENT_COPY.try.title,
    ]);
    expect(container.textContent).toContain(ACCENT_COPY.line);
    expect(container.textContent).toContain("Press play");
    expect(container.textContent).toContain("Say the same line out loud");
  });

  it("plays the Slavic-accent clip and no other", () => {
    render();
    const sources = [...container.querySelectorAll("audio")].map((el) => el.getAttribute("src"));
    expect(sources).toEqual([ACCENT_CLIP_SRC]);
    expect(ACCENT_CLIP_SRC).toBe("/examples/slavic-accent-sample.mp3");
    expect(container.innerHTML).not.toContain("founder-take");
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe(`Play ${ACCENT_COPY.listen.clip}`);
  });

  it("does not claim a filler count", () => {
    render();
    expect(container.textContent?.toLowerCase()).not.toContain("filler");
    expect(JSON.stringify(ACCENT_COPY).toLowerCase()).not.toContain("filler");
  });
});
