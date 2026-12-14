/*
STORY    A speaker can read a saved Life Panel response after the panel retires.
OUTCOME
  O1  Saved words and proposal status survive without an action into a retired page.
  O2  Invalid cards add nothing to ordinary messages.
PROVES   O1 -> "keeps the saved words and proposal status without an Open action"
         O2 -> "leaves invalid cards out of the conversation"
*/
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { LifeChatCard } from "./LifeChatLayer";

it("keeps the saved words and proposal status without an Open action", () => {
  const raw = {
    view: "principles", title: "A reminder", lines: ["Line one", 42, "Line two"],
    phrase: "Listen first", awaiting_approval: true,
  };
  const html = renderToStaticMarkup(<LifeChatCard raw={raw} />);
  for (const word of ["A reminder", "Line one", "Line two", "Listen first", "Proposed"]) {
    expect(html).toContain(word);
  }
  expect(html).not.toContain("href=");
  expect(html).not.toContain("42");
});

it("leaves invalid cards out of the conversation", () => {
  for (const raw of [null, { view: " ", lines: ["Hidden"] }, { view: "principles", lines: [3] }]) {
    expect(renderToStaticMarkup(<LifeChatCard raw={raw} />)).toBe("");
  }
});
