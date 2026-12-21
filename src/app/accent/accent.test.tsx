// @vitest-environment jsdom
/*
STORY    As an accent coach, I want the demo with my Slavic take in the flat
         player, so that the corrected voice and every other word stay as
         they are.
OUTCOME
  O1  /accent shows the example drill's steps and words.
  O2  The flat player is the uploaded Slavic take. The corrected player
      stays the AI clip. /example-drill still plays the founder's flat take.
PROVES   O1 -> "shows the same drill"
         O2 -> "swaps only the flat clip"
WHY      If removed: /accent could change the drill, or /example-drill could
         lose the founder's flat take.
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import ExampleDrill from "../example-drill/ExampleDrill";
import { EXAMPLE_DRILL_COPY } from "../example-drill/exampleDrillCopy";
import AccentDrill from "./AccentDrill";
import { ACCENT_FLAT_SRC } from "./accentCopy";

const SAID_SRC = "/examples/founder-take-said.mp3";
const AI_SRC = "/examples/founder-take-ai.mp3";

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

function sources() {
  return [...container.querySelectorAll("audio")].map((el) => el.getAttribute("src"));
}

describe("/accent", () => {
  it("shows the same drill", () => {
    act(() => {
      root.render(createElement(AccentDrill));
    });
    expect(container.textContent).toContain(EXAMPLE_DRILL_COPY.title);
    expect(container.textContent).toContain(EXAMPLE_DRILL_COPY.feedforward.flat.head);
    expect(container.textContent).toContain(EXAMPLE_DRILL_COPY.feedforward.charismatic.head);
    expect(container.textContent).toContain("AI version of your voice");
    expect(container.querySelector("[data-walk-player]")).not.toBeNull();
    expect(container.querySelector("[data-walk-me]")).not.toBeNull();
  });

  it("swaps only the flat clip", () => {
    act(() => {
      root.render(createElement(AccentDrill));
    });
    expect(sources()).toEqual([ACCENT_FLAT_SRC, AI_SRC]);
    expect(ACCENT_FLAT_SRC).toBe("/examples/slavic-accent-sample.mp3");
    expect(AI_SRC).toBe("/examples/founder-take-ai.mp3");

    act(() => {
      root.render(createElement(ExampleDrill));
    });
    expect(sources()).toEqual([SAID_SRC, AI_SRC]);
    expect(SAID_SRC).toBe("/examples/founder-take-said.mp3");
  });
});
