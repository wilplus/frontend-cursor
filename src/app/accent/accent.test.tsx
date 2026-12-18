// @vitest-environment jsdom
/*
STORY    As an accent coach, I want a page that plays a Slavic-accent take
         and the corrected voice, so that my student knows what to press,
         what to copy, and what to say back.
OUTCOME
  O1  /accent shows Listen, Corrected voice, and Say it back, in that
      order, with the spoken line.
  O2  The Slavic-accent clip plays first and the corrected clip second.
      The flat founder take is not on this page.
  O3  The page does not claim a filler count.
PROVES   O1 -> "shows the three steps and the line"
         O2 -> "plays the Slavic accent, then the corrected voice"
         O3 -> "does not claim a filler count"
WHY      If removed: /accent could drop the corrected voice, add a filler
         claim, or lose the step a coach tells a student to do.
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AccentDrill from "./AccentDrill";
import { ACCENT_CLIP_SRC, ACCENT_CORRECTED_SRC, ACCENT_COPY } from "./accentCopy";
import { WALK_COPY } from "@/components/willab/idealEditCopy";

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
      ACCENT_COPY.corrected.title,
      ACCENT_COPY.try.title,
    ]);
    expect(container.textContent).toContain(ACCENT_COPY.line);
    expect(container.textContent).toContain("Press play");
    expect(container.textContent).toContain("Say the same line out loud");
  });

  it("plays the Slavic accent, then the corrected voice", () => {
    render();
    const sources = [...container.querySelectorAll("audio")].map((el) => el.getAttribute("src"));
    expect(sources).toEqual([ACCENT_CLIP_SRC, ACCENT_CORRECTED_SRC]);
    expect(ACCENT_CLIP_SRC).toBe("/examples/slavic-accent-sample.mp3");
    expect(ACCENT_CORRECTED_SRC).toBe("/examples/founder-take-ai.mp3");
    expect(container.innerHTML).not.toContain("founder-take-said");
    const labels = [...container.querySelectorAll("button")].map((el) => el.getAttribute("aria-label"));
    expect(labels).toEqual([`Play ${ACCENT_COPY.listen.clip}`, `Play ${WALK_COPY.aiVoiceLabel}`]);
  });

  it("does not claim a filler count", () => {
    render();
    expect(container.textContent?.toLowerCase()).not.toContain("filler");
    expect(JSON.stringify(ACCENT_COPY).toLowerCase()).not.toContain("filler");
  });
});
