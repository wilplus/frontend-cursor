/*
STORY    As a speaker on a shared device, I want my unfinished talk setups visible only to me, so that nobody sees my plans.
OUTCOME
  O1  Another account, or someone signed out, sees none of my drafts.
PROVES   O1 -> is scoped per account, so a switch never shows another person's draft
*/
import { beforeEach, describe, expect, it } from "vitest";

import {
  beginSetupDraft,
  beginSetupDraftWithTopic,
  listSetupDrafts,
  readActiveSetupDraft,
  saveSetupDraft,
  type SetupDraftFields,
} from "./setupDraft";

/* The vitest environment is node — a Map-backed localStorage stands in. */
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: () => null,
  length: 0,
} as Storage;

const BLANK: SetupDraftFields = {
  step: 0,
  topic: "",
  audience: "",
  desiredCallToAction: "",
  lengthSec: null,
  slides: [{ title: "", body: "" }],
  presentationRef: null,
  strategicContext: "",
};

function activeId(owner: string | null): string {
  const a = readActiveSetupDraft(owner);
  if (!a) throw new Error("no active draft");
  return a.id;
}

describe("setup drafts", () => {
  beforeEach(() => mem.clear());

  it("is scoped per account, so a switch never shows another person's draft", () => {
    beginSetupDraft("u1");
    saveSetupDraft("u1", activeId("u1"), { ...BLANK, topic: "mine" });
    expect(listSetupDrafts("u2")).toEqual([]);
    expect(listSetupDrafts(null)).toEqual([]);
  });

  it("keeps a deck uploaded from the chat before the first setup answer", () => {
    const deck = { presentationRef: "/files/slides.pdf", slides: [{ title: "Pilot", body: "Approve the pilot" }] };
    beginSetupDraftWithTopic("u1", null, deck);
    expect(readActiveSetupDraft("u1")?.draft).toMatchObject({ topic: "", ...deck });
    expect(readActiveSetupDraft("u2")).toBeNull();
  });
});
