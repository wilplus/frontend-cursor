/*
STORY    As a speaker with no slides, I want to record against a default deck,
         so that my Take is still split into slide paragraphs.
OUTCOME
  O1  A regular Take without a PDF uses the default deck even when old setup
      data contains a topic or transcript in its slide rows.
  O2  My uploaded deck is used unchanged, including image-only slides.
  O3  The default deck handed back by the project's setup for Take 2 is still
      the default deck. A guided answer can still show its question.
PROVES   O1 -> "a deckless speaker records against the default"
         O2 -> "a speaker's uploaded deck is kept as it is"
         O3 -> "the stand-in deck handed back by the project's setup ..."
*/
import { describe, expect, it } from "vitest";
import {
  DEFAULT_DECK,
  deckForRecording,
} from "./defaultDeck";

describe("deckForRecording — the substitution rule", () => {
  const uploaded = [{ title: "Our numbers", body: "Q3 revenue." }, { title: "", body: "" }];

  it("a deckless speaker records against the default", () => {
    expect(DEFAULT_DECK).toHaveLength(3);
    const oldDraft = [{ title: "Choosing a new mattress", body: "I’m going to talk about the mattress." }];
    for (const withoutUpload of [null, undefined, [], oldDraft]) {
      const r = deckForRecording(withoutUpload);
      expect(r.isDefault).toBe(true);
      expect(r.slides).toEqual(DEFAULT_DECK);
    }
  });

  it("a speaker's uploaded deck is kept as it is", () => {
    const r = deckForRecording(uploaded, "https://example.test/deck.pdf");
    expect(r.isDefault).toBe(false);
    expect(r.slides).toEqual(uploaded);
  });

  it("the stand-in deck handed back by the project's setup is still the stand-in deck (founder 2026-10-16: Take 2 mirrors Take 1)", () => {
    // The saved setup returns a deckless Take 1's slides as bare rows, as
    // the backend stores them: trimmed, no artwork.
    const fromServer = DEFAULT_DECK.map((s) => ({ title: s.title, body: s.body.trim() }));
    const r = deckForRecording(fromServer, null);
    expect(r.isDefault).toBe(true);
    expect(r.slides).toEqual(DEFAULT_DECK);
    const question = [{ title: "What do I say to my first customer?", body: "" }];
    expect(deckForRecording(question, null, { showPromptSlides: true })).toEqual({
      slides: question, isDefault: false,
    });
    // A served PDF is the speaker's presentation whatever its text says.
    expect(deckForRecording(fromServer, "https://example.test/deck.pdf").isDefault).toBe(false);
  });
});
