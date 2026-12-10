// @vitest-environment jsdom
/*
STORY    As the founder, I want the AI page to start from the recordings, so that finishing one moment opens the next and finishing a recording opens the next recording.
OUTCOME
  O1  The list shows Internal and External, and Upload adds an External recording. There is no progress bar.
  O2  Finishing a moment opens the next moment of that recording.
  O3  Finishing the last moment of a recording opens the first moment of the next recording.
PROVES   O1 -> "the list names the source and an upload is external"
         O2 -> "finishing a moment opens the next moment"
         O3 -> "finishing a recording opens the next recording"
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import AiReviewQueue from "./AiReviewQueue";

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

function clickText(text: string) {
  const node = [...container.querySelectorAll("button")].find((button) => button.textContent?.includes(text));
  if (!node) throw new Error(`missing ${text}`);
  act(() => node.click());
}

function labelMoment(stamp: string) {
  clickText(stamp);
  clickText("Yes");
  clickText("Confirm fragment");
  clickText("Confirm label");
  clickText("Confirm rewrite");
}

describe("the recording list", () => {
  it("names the source and an upload is external", () => {
    act(() => root.render(createElement(AiReviewQueue)));
    expect(container.textContent).toContain("Internal");
    expect(container.textContent).toContain("External");
    expect(container.textContent).toContain("Take 4");
    expect(container.textContent).toContain("board-meeting.m4a");
    expect(container.textContent).not.toContain("of 12");
    expect(container.querySelector("progress")).toBeNull();
    clickText("Upload");
    expect(container.textContent).toContain("uploaded-clip.m4a");
    const added = [...container.querySelectorAll("section")].find((section) => section.textContent?.includes("uploaded-clip.m4a"));
    expect(added?.textContent).toContain("External");
  });

  it("opens the next moment after a label", () => {
    act(() => root.render(createElement(AiReviewQueue)));
    clickText("Take 4");
    labelMoment("0:41–0:55");
    expect(container.textContent).toContain("Trembling?");
    expect(container.textContent).toContain("Take 4 · 1:10–1:18");
  });

  it("opens the next recording after the last moment", () => {
    act(() => root.render(createElement(AiReviewQueue)));
    clickText("Take 4");
    labelMoment("1:40–1:52");
    expect(container.textContent).toContain("Trembling?");
    expect(container.textContent).toContain("board-meeting.m4a · 0:18–0:27");
  });
});
