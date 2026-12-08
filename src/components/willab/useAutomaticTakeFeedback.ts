"use client";

import { useEffect, useRef } from "react";
import { fetchIdealText, type DocumentSuggestion } from "@/services/api/idealText";
import type { LoungeMessage, LoungeMessageDraft } from "@/services/api/loungeMessages";
import { fetchSessionReadout } from "@/services/api/sessionReadout";
import type { TrainingArc, TrainingTake } from "@/services/api/trainings";
import { stableUuid } from "@/lib/willab/walkThread";
import type { ReadoutPayload } from "./readout";

type FeedbackKind = "strength" | "improve";
type FeedbackMoment = { snippetId: string; note: string };
const MOMENTS: FeedbackKind[] = ["strength", "improve"];
const RETRY_DELAYS = [2_000, 5_000, 12_000];

function strongestSuggestion(item: DocumentSuggestion) {
  return (item.highestMoment || item.walkSlot === "strongest") &&
    (item.bookmarkTier ? item.bookmarkTier === "confident" :
      item.feedbackFamily === "confident_voice" || item.feedbackFamily === "great_formulation" || item.openCard === "praise");
}

export function takeFeedbackMoments(arcId: string, takeId: string, readout: ReadoutPayload,
  suggestions: readonly DocumentSuggestion[]) {
  const snippets = readout.snippets.filter((snippet) => snippet.id && snippet.transcript.trim() &&
    snippet.durationMs > 0 && (snippet.audioRef || readout.parentAudioRef));
  const source = new Map(snippets.map((snippet) => [snippet.id, snippet.transcript.trim()]));
  const available = suggestions.filter((item) => item.takeSessionId === takeId && item.snippetId && source.has(item.snippetId));
  const published = readout.feedbackItems.filter((item) => item.evidence.projectId === arcId &&
    item.evidence.takeId === takeId && item.userDecision !== "rejected" && item.reviewState !== "not_confirmed" &&
    item.evidence.pieceId && source.has(item.evidence.pieceId) && item.evidence.evidenceSpan.text.trim() &&
    source.get(item.evidence.pieceId)?.includes(item.evidence.evidenceSpan.text.trim()));

  const strengthChoices = [
    ...available.filter(strongestSuggestion).map((item) => ({
      snippetId: item.snippetId,
      note: item.praiseReason?.paragraphs.join("\n\n") || item.praiseLine,
    })),
    ...published.filter((item) => item.family !== "rewrite_for_clarity")
      .map((item) => ({ snippetId: item.evidence.pieceId, note: item.message })),
    ...snippets.filter((snippet) => snippet.coach?.tag === "strong")
      .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity))
      .map((snippet) => ({ snippetId: snippet.id, note: snippet.coach?.note })),
  ];
  const strength = supportedMoment(strengthChoices);
  const improveChoices = [
    ...available.filter((item) => item.walkSlot === "weakest" || item.walkSlot === "between" || item.feedbackFamily === "rewrite_clarity")
      .map((item) => ({ snippetId: item.snippetId, note: item.practiceExercise?.instruction || item.rewriteMove })),
    ...published.filter((item) => item.family === "rewrite_for_clarity").map((item) => ({
      snippetId: item.evidence.pieceId, note: item.applicationGuidance || item.message,
    })),
    ...snippets.filter((snippet) => snippet.coach?.tag === "to_work_on")
      .map((snippet) => ({ snippetId: snippet.id, note: snippet.coach?.when || snippet.coach?.note })),
  ];
  return { strength, improve: supportedMoment(improveChoices.filter((item) => item.snippetId !== strength?.snippetId)) };
}

function supportedMoment(choices: { snippetId: string | null | undefined; note: string | null | undefined }[]): FeedbackMoment | null {
  const choice = choices.find((item) => item.snippetId && item.note?.trim());
  return choice?.snippetId && choice.note ? { snippetId: choice.snippetId, note: choice.note.trim() } : null;
}

export function automaticFeedbackRows(rows: readonly LoungeMessage[], take: string) {
  return MOMENTS.flatMap((kind) => rows.findLast((row) =>
    row.role === "bot" && row.metadata?.automatic_take_feedback === kind && row.metadata.take_session_id === take) ?? []);
}

function draftFor(kind: FeedbackKind, moment: FeedbackMoment, arc: string, take: string, index: number): LoungeMessageDraft {
  const practice = kind === "improve";
  return {
    clientId: stableUuid(`automatic-take-feedback:${arc}:${take}:${kind}`),
    kind: "text", role: "bot", body: moment.note,
    metadata: {
      arc_id: arc, take_session_id: take, take_index: index, automatic_take_feedback: kind,
      project_chat: true, take_exchange: false, live_take_feedback: true,
      coach_moment: { arc_id: arc, take_session_id: take, snippet_id: moment.snippetId,
        playback: true, practise: practice, ...(practice ? { intervention: "ai_audio" } : {}) },
    },
  };
}

/** Use the published exact-span feedback for the Take in this chat. Each
 * supported moment has its own idempotency key so late feedback can arrive
 * without repeating what the speaker already saw. */
export function useAutomaticTakeFeedback(project: TrainingArc, take: TrainingTake | undefined, rows: readonly LoungeMessage[],
  save: (draft: LoungeMessageDraft) => Promise<void>, enabled: boolean, processing: boolean) {
  const latest = useRef({ rows, save });
  latest.current = { rows, save };
  const arc = project.arcId;
  const sessionId = take?.sessionId;
  const takeIndex = take?.takeIndex;
  const recordedAt = take?.createdAt;

  useEffect(() => {
    if (!enabled || processing || !sessionId || !takeIndex) return;
    const session = sessionId;
    const index = takeIndex;
    let active = true;
    let timer: number | undefined;
    const saved = new Set<unknown>();
    function remaining() {
      for (const row of automaticFeedbackRows(latest.current.rows, session)) {
        saved.add(row.metadata?.automatic_take_feedback);
      }
      return MOMENTS.filter((kind) => !saved.has(kind));
    }
    const engaged = latest.current.rows.some((row) => row.role === "user" && recordedAt &&
      Date.parse(row.client_created_at) > Date.parse(recordedAt));
    if (engaged || !remaining().length) return;

    async function deliver(attempt: number) {
      try {
        const [result, document] = await Promise.all([fetchSessionReadout(session), fetchIdealText(arc)]);
        if (active && result) {
          const suggestions = document.kind === "single" ? document.suggestions ?? [] : [];
          const feedback = takeFeedbackMoments(arc, session, result.readout, suggestions);
          for (const kind of remaining()) {
            const moment = feedback[kind];
            if (!active || !moment) continue;
            await latest.current.save(draftFor(kind, moment, arc, session, index));
            saved.add(kind);
          }
        }
      } catch {
        // The same draft can be retried after a failed read or append.
      }
      if (active && remaining().length && attempt < RETRY_DELAYS.length) {
        timer = window.setTimeout(() => void deliver(attempt + 1), RETRY_DELAYS[attempt]);
      }
    }

    void deliver(0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [enabled, processing, arc, sessionId, takeIndex, recordedAt]);
}
