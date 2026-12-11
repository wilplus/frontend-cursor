// @vitest-environment jsdom
/*
STORY    As a speaker, the support sits in the bubble I already have, and
         the mic is ready for that line.
OUTCOME
  O1  The lead-in and the target line are both visible. Skip is the
      existing leave word. Nothing marks a control.
  O2  The mic is ready for that reply, and it is not after the speaker
      has gone on.
PROVES   O1 -> "shows the line before and the target line"
         O2 -> "the mic is ready, then ordinary again"
WHY      N773, N782 and N785.
*/
import { act, createElement } from "react";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import type { LoungeMessage } from "@/services/api/loungeMessages";
import { supportDraft, type TrembleSupport } from "@/services/api/trembleSupport";
import { ChatPracticeReply, useChatPractice } from "./ChatPractice";

const view: TrembleSupport = {
  take_id: "take-1", moment_id: "clip-1", support: "plain_retry",
  text: "Try that line again", lead_in: "once upon a time",
  target_line: "the line", offer: "Want to try it now?", after_skip: "Next Take, then.",
};

function message(draft = supportDraft("arc-1", "take-1", 2, view), body = draft.body): LoungeMessage {
  return {
    client_id: draft.clientId ?? "offer", role: draft.role, kind: draft.kind, body,
    metadata: { ...draft.metadata, arc_id: "arc-1" }, client_created_at: "2026-12-11T10:00:00.000Z",
  };
}

function Probe({ rows }: { rows: LoungeMessage[] }) {
  const practice = useChatPractice(rows, "arc-1");
  return createElement("div", {
    "data-ready": practice.ready ? "yes" : "no",
    "data-reply": practice.replyId ?? "",
  });
}

describe("the support in the existing bubble", () => {
  let root: Root | undefined;
  afterEach(() => { act(() => root?.unmount()); root = undefined; });

  function draw(node: ReturnType<typeof createElement>) {
    const host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root?.render(node));
    return host;
  }

  it("shows the line before and the target line", () => {
    const offer = message();
    const host = draw(createElement(ChatPracticeReply, {
      plan: { tool: "tremble", words: "the line", leadIn: "once upon a time" },
      reference: { arc_id: "arc-1", take_session_id: "take-1", snippet_id: "clip-1", practise: true, playback: false },
      replyId: offer.client_id,
    }));
    expect(host.querySelector("[data-tremble-lead-in]")?.textContent).toBe("once upon a time");
    expect(host.querySelector("[data-practice-words]")?.textContent).toBe("the line");
    expect(host.querySelector("[data-tremble-skip]")?.textContent).toBe("Skip");
    expect(host.querySelector("[data-control]")).toBeNull();
    expect(host.textContent).not.toContain("control");
  });

  it("the mic is ready, then ordinary again", () => {
    const offer = message();
    const open = draw(createElement(Probe, { rows: [offer] }));
    expect(open.querySelector("[data-ready]")?.getAttribute("data-ready")).toBe("yes");
    expect(open.querySelector("[data-reply]")?.getAttribute("data-reply")).toBe(offer.client_id);
    act(() => root?.unmount());
    const gone = message(
      { ...supportDraft("arc-1", "take-1", 2, view), clientId: "closed" },
      "Next Take, then.",
    );
    gone.metadata = { arc_id: "arc-1", chat_practice_resolution: { keep_offer: false } };
    const closed = draw(createElement(Probe, { rows: [offer, gone] }));
    expect(closed.querySelector("[data-ready]")?.getAttribute("data-ready")).toBe("no");
  });
});
