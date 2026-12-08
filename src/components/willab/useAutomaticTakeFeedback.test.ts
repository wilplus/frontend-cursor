/*
STORY A speaker gets playback-backed feedback on the Take they just recorded.
OUTCOME The chat can identify a moment that worked and a different passage to work on.
PROVES Each observation belongs to the recorded Take and carries its exact passage.
WHY Feedback should never use audio or words from an unrelated fragment.
*/
import { expect, test } from "vitest";

import { mapReadoutPayload } from "./readout";
import { takeFeedbackMoments } from "./useAutomaticTakeFeedback";

const ARC = "library";
const TAKE = "friday";
const spoken = [
  { id: "request", transcript: "I’m asking the board to keep the library open later.",
    start_offset_ms: 0, duration_ms: 2200 },
  { id: "deadline", transcript: "We need a decision by Friday.",
    start_offset_ms: 5000, duration_ms: 2700 },
];

function feedback(id: string, family: string, segment: typeof spoken[number], note: string, take = TAKE) {
  return {
    id, family, message: note, review_state: "reviewed",
    evidence: {
      project_id: ARC, take_id: take, piece_id: segment.id, slide_index: 0, paragraph_index: 0,
      evidence_span: { start: 0, end: segment.transcript.length, text: segment.transcript },
    },
  };
}

test("returns two distinct audible moments from the current Take", () => {
  const readout = mapReadoutPayload({
    parent_audio_ref: "https://example.test/library.webm", snippets: spoken,
    feedback_items: [
      feedback("older", "confident_voice", spoken[1], "Older confidence note.", "earlier"),
      feedback("praise", "confident_voice", spoken[0], "You make the request explicit."),
      feedback("duplicate", "rewrite_for_clarity", spoken[0], "Same passage."),
      feedback("suggestion", "rewrite_for_clarity", spoken[1], "Give Friday a beat of its own."),
    ],
  });
  expect(takeFeedbackMoments(ARC, TAKE, readout, [])).toEqual({
    strength: { snippetId: "request", note: "You make the request explicit." },
    improve: { snippetId: "deadline", note: "Give Friday a beat of its own." },
  });
});

test("leaves the improvement empty when its cited words belong to a different passage", () => {
  const wrong = { ...spoken[1], transcript: spoken[0].transcript };
  const readout = mapReadoutPayload({
    parent_audio_ref: "https://example.test/library.webm", snippets: spoken,
    feedback_items: [feedback("wrong", "rewrite_for_clarity", wrong, "Change the ending.")],
  });
  expect(takeFeedbackMoments(ARC, TAKE, readout, [])).toEqual({ strength: null, improve: null });
});
