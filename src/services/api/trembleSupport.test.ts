/*
STORY    As a speaker, one trembling spot shows me one support in words.
         I can try that line or go on to the next Take.
OUTCOME
  O1  The bubble keeps Will's sentence, the offer, the lead-in and the
      target line, and no measure, cause, or decision.
  O2  A control and any other plain retry use the same fields.
  O3  Skip says the next-Take line. A second offer is the same support.
      The chat has no third.
  O4  Praise is saved only when the check returns it, and it replays the try.
      Otherwise the chat adds no sentence about failing.
  O5  A support already in the thread keeps its id when the wording changes.
PROVES   O1 -> "keeps the sentence, the line and the offer"
         O2 -> "a control has the same fields as any other plain retry"
         O3 -> "a skip is offered once more and not a third time"
         O4 -> "praise replays the try, and a miss adds no sentence"
         O5 -> "a sent support keeps its id"
WHY      N782 and N785. Words only, and the loop stays open.
*/
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LoungeMessage, LoungeMessageDraft } from "@/services/api/loungeMessages";
import { bffOkBody } from "@/lib/api/bffFetch";
import { deliverTrembleSkip, deliverTrembleTry } from "@/components/willab/useTrembleSupport";
import { boundMicLabel, micIsTrying, speakerView, supportClientId, supportDraft, type TrembleSupport } from "./trembleSupport";

vi.mock("@/lib/api/bffFetch", () => ({ bffOkBody: vi.fn() }));

const HIDDEN = [
  "did_it", "steadier", "decision", "ladder_version", "writer_version", "suggestion",
  "also_heard", "measures", "measure", "breath_and_pause", "hard_word", "searching",
  "control", "sampled", "failures", "credited", "cause_pick", "rules_version", "cause",
];

const view: TrembleSupport = {
  take_id: "take-1", moment_id: "clip-1", support: "coaching",
  text: "Take a breath before this line.", lead_in: "once upon a time",
  target_line: "the line", offer: "Want to try it now?", after_skip: "Next Take, then.",
};

function keys(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => keys(item, found));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      found.push(key);
      keys(item, found);
    }
  }
  return found;
}

function asMessage(draft: LoungeMessageDraft): LoungeMessage {
  return {
    client_id: draft.clientId ?? "missing", role: draft.role, kind: draft.kind,
    body: draft.body, metadata: draft.metadata, client_created_at: "2026-12-11T10:00:00.000Z",
  };
}

function saved(drafts: LoungeMessageDraft[]) {
  return vi.fn(async (draft: LoungeMessageDraft) => { drafts.push(draft); });
}

describe("a trembling support in the chat", () => {
  afterEach(() => { vi.clearAllMocks(); });

  it("keeps the sentence, the line and the offer", () => {
    const noisy = { ...view, decision: "praise", cause: "breath_and_pause", measures: { gap: 1 }, control: true };
    expect(speakerView(noisy)).toEqual(view);
    const draft = supportDraft("arc-1", "take-1", 2, view);
    expect(draft.body).toBe("Take a breath before this line.\n\nWant to try it now?");
    expect(draft.metadata?.chat_practice).toEqual({ tool: "tremble", words: "the line", lead_in: "once upon a time" });
    expect((draft.metadata?.coach_moment as { snippet_id: string }).snippet_id).toBe("clip-1");
    for (const hidden of HIDDEN) expect(keys(draft)).not.toContain(hidden);
  });

  it("a control has the same fields as any other plain retry", () => {
    const plain = speakerView({ ...view, support: "plain_retry", text: "Try that line again", control: true });
    const coaching = speakerView(view);
    expect(plain?.text).toBe("Try that line again");
    expect(Object.keys(supportDraft("arc-1", "take-1", 2, plain!)).sort())
      .toEqual(Object.keys(supportDraft("arc-1", "take-1", 2, coaching!)).sort());
    expect(keys(supportDraft("arc-1", "take-1", 2, plain!))).not.toContain("control");
  });

  it("a skip is offered once more and not a third time", async () => {
    const drafts: LoungeMessageDraft[] = [];
    const offer = asMessage(supportDraft("arc-1", "take-1", 2, view));
    vi.mocked(bffOkBody)
      .mockResolvedValueOnce({ ok: true, text: "Next Take, then.", support: view, decision: "left", cause: "unclear" })
      .mockResolvedValueOnce({ ok: true, text: "Next Take, then.", decision: "left" });
    await deliverTrembleSkip(offer, [], saved(drafts));
    expect(drafts.map((draft) => draft.body)).toEqual(["Skip", "Next Take, then.", view.text + "\n\n" + view.offer]);
    expect(drafts[2]?.clientId).toBe(supportClientId("take-1", "clip-1", true));
    const second = asMessage(drafts[2]!);
    await deliverTrembleSkip(second, drafts.map(asMessage), saved(drafts));
    expect(drafts.at(-1)?.body).toBe("Next Take, then.");
    expect(drafts.at(-1)?.metadata?.chat_practice_resolution).toEqual({ keep_offer: false });
    expect(drafts.filter((draft) => draft.metadata?.chat_practice)).toHaveLength(1);
    for (const hidden of HIDDEN) expect(keys(drafts)).not.toContain(hidden);
  });

  it("praise replays the try, and a miss adds no sentence", async () => {
    const drafts: LoungeMessageDraft[] = [];
    const offer = asMessage(supportDraft("arc-1", "take-1", 2, { ...view, support: "plain_retry", text: "Try that line again" }));
    const spoken = { text: "the line", turnId: "11111111-1111-4111-8111-111111111111", receipt: "signed", durationMs: 900 };
    vi.mocked(bffOkBody).mockResolvedValueOnce({ ok: true, decision: "wait", measures: {} });
    await deliverTrembleTry(offer, spoken, [], saved(drafts));
    const sent = vi.mocked(bffOkBody).mock.calls[0]?.[1] as { json?: Record<string, unknown> } | undefined;
    expect(sent?.json).toEqual({ take_session_id: "take-1", voice_receipt: "signed" });
    expect(drafts[0]?.body).toBe("the line");
    expect(drafts[1]?.body).toBe("");
    expect(drafts[1]?.metadata?.chat_practice_resolution).toEqual({ keep_offer: false });
    expect(keys(drafts)).not.toContain("decision");
    vi.mocked(bffOkBody).mockResolvedValueOnce({ ok: true, support: "praise", text: "You left the gap.", decision: "praise" });
    const praised: LoungeMessageDraft[] = [];
    await deliverTrembleTry(offer, { ...spoken, turnId: "22222222-2222-4222-8222-222222222222" }, [], saved(praised));
    expect(praised[1]?.body).toBe("You left the gap.");
    expect(praised[1]?.metadata?.chat_voice_focus).toEqual({
      source: "clip", turn_id: "22222222-2222-4222-8222-222222222222", playback: true,
    });
  });

  it("a sent support keeps its id", () => {
    const first = supportDraft("arc-1", "take-1", 2, view);
    const edited = supportDraft("arc-1", "take-1", 2, { ...view, text: "A later sentence." });
    expect(edited.clientId).toBe(first.clientId);
    expect(edited.body).not.toBe(first.body);
    expect(supportClientId("take-1", "clip-1", true)).not.toBe(first.clientId);
    const offer = asMessage(first);
    expect(boundMicLabel(micIsTrying(false, offer.client_id, [offer]), "en", "Record your answer")).toBe("Record a try");
    expect(boundMicLabel(micIsTrying(false, undefined, [offer]), "pl", "Nagraj odpowiedź")).toBe("Nagraj odpowiedź");
  });
});
