import type { CoachMomentReference } from "@/services/api/coachMoment";
/* -------------------------------------------------------------------------- */
/*  loungePrompts — the Lounge bot's quick-action button vocabulary (B-1/B-2)  */
/*                                                                            */
/*  Wave-3 B-1 replaced the proactive three-chip row (#119) with contextual    */
/*  actions: ordinary turns carry one `suggested_action`; an explicit          */
/*  project-boundary decision may carry the exact two `suggested_actions`.     */
/*  under the reply. B-2 reuses the same vocabulary for the one proactive       */
/*  "review strong sides" button after a training is sent. No more chip rows,   */
/*  no FE intent logic — the classification is BE-owned.                        */
/* -------------------------------------------------------------------------- */

import { SKIP } from "@/lib/willab/leaveWords";
import { uiText, type UiLocale } from "@/lib/uiLocale";
import type { LoungeMessage } from "@/services/api/loungeMessages";
import type { ComposerMic } from "./chats/ChatComposer";

export type ChipAction =
  | "trainings"
  | "audit"
  | "create_new_project"
  | "replace_pdf"
  | "edit_current_slide"
  | "feedback_skip"
  | "start_first_recording"
  | "record_short_clip"
  | "include_archived_chats"
  | "focus_this_chat"
  | "use_found_recording"
  | "continue_to_practice"
  | "pick_talk_deadline"
  | "calendar15_rehearsal"
  | "finish_practice"
  | "answer_introduction"
  | "edit_talk_setup";

export const CHIP_LABEL: Record<ChipAction, string> = {
  trainings: "Open chats",
  audit: "Open audit",
  create_new_project: "Create new project",
  replace_pdf: "Replace PDF",
  edit_current_slide: "Edit the text",
  // Under "What was missing?" (WIL-74, founder 2026-10-19).
  feedback_skip: SKIP,
  // Under Will's hello to a signed-out visitor before their first Take
  // (founder 2026-10-29); the empty Lounge's own button, same words.
  start_first_recording: "Start your first recording",
  record_short_clip: "Record a short clip",
  include_archived_chats: "Include archived chats",
  focus_this_chat: "Focus on this chat",
  use_found_recording: "Use this recording",
  continue_to_practice: "Continue to Practice",
  pick_talk_deadline: "Choose date",
  calendar15_rehearsal: "Quick rehearsal",
  finish_practice: "Finish practice",
  answer_introduction: "Answer",
  edit_talk_setup: "Change speaking date",
};

const POLISH_CHIP_LABELS: Partial<Record<ChipAction, string>> = {
  record_short_clip: "Nagraj krótką próbkę",
  include_archived_chats: "Uwzględnij zarchiwizowane czaty",
  focus_this_chat: "Skup się na tym czacie",
  use_found_recording: "Użyj tego nagrania",
  continue_to_practice: "Przejdź do ćwiczeń",
  pick_talk_deadline: "Wybierz datę",
  calendar15_rehearsal: "Krótka próba",
  finish_practice: "Zakończ trening",
  answer_introduction: "Odpowiedz",
  edit_talk_setup: "Zmień termin wystąpienia",
};

/** Fixed quick-action copy. Conversation text remains exactly as received. */
export function chipLabel(action: ChipAction, locale: UiLocale, setup = false, introduction = false): string {
  if (introduction && action === "continue_to_practice") return locale === "pl" ? "Przejdź do treningu" : "Continue to Coaching";
  if (setup && action === "start_first_recording") return locale === "pl" ? "Rozpocznij nagranie" : "Start Take";
  if (action === "create_new_project") return uiText(locale, "createNewProject");
  if (action === "start_first_recording") return uiText(locale, "startFirstRecording");
  return (locale === "pl" ? POLISH_CHIP_LABELS[action] : undefined) ?? CHIP_LABEL[action];
}

// `record_again` is intentionally NOT a chip: the bot points at the permanent
// "Start official recording" button in words instead of rendering an in-app
// record CTA (#119 / reversal of #4). `start_first_recording` is the one
// exception: a signed-out visitor who writes before their first Take has no
// record button left once the empty Lounge's goes (founder 2026-10-29). `strong_sides` was removed in R4-13
// (the strong-sides surface is gone; the trainings tab is the destination).
// `arc_checkout` was removed with the $25/arc paywall (only $5 moments is paid).
// `create_project_from_updated_deck` and `keep_current_project` were removed
// with N257 (founder 2026-10-29): a new deck stays in the same project, and
// Will's `update_slides` is never a chip; the upload card takes the message
// box's place (UpdateSlides.tsx). An old row that still carries them shows
// no button. A no-recording reply can offer the conversational mic.
const VALID_ACTIONS: readonly ChipAction[] = [
  "trainings",
  "audit",
  "create_new_project",
  "replace_pdf",
  "edit_current_slide",
  "feedback_skip",
  "start_first_recording",
  "record_short_clip",
  "include_archived_chats",
  "focus_this_chat",
  "use_found_recording",
  "continue_to_practice",
  "pick_talk_deadline",
  "calendar15_rehearsal",
  "edit_talk_setup",
];

/**
 * S1 (B-1) — coerce the BE's `suggested_action` wire value into a known
 * ChipAction, or null. Absent / null / unknown → null → the FE renders no
 * button. This is the graceful-degradation seam: on every turn until BE-2
 * ships the field, `suggested_action` is undefined and no button appears.
 */
export function coerceSuggestedAction(raw: unknown): ChipAction | null {
  return typeof raw === "string" &&
    (VALID_ACTIONS as readonly string[]).includes(raw)
    ? (raw as ChipAction)
    : null;
}

/** Additive multi-action wire contract. Old bot rows still carry the singular
 * field; new project-boundary replies can carry the exact two-button choices
 * without encoding UI labels into prose. */
export function coerceSuggestedActions(raw: unknown): ChipAction[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(coerceSuggestedAction)
    .filter((value): value is ChipAction => value !== null)
    .filter((value, index, all) => all.indexOf(value) === index);
}

/** Interpret completed historical Introductions without sending a new chat turn on open. */
function finishedIntroduction(setup: unknown): boolean {
  return typeof setup === "object" && setup !== null && "introduction" in setup && setup.introduction === true
    && "step" in setup && setup.step === "ready" && !("coaching_started" in setup && setup.coaching_started === true);
}

export function introductionCompletionBody(message: LoungeMessage, locale: UiLocale): string {
  const meta = message.metadata;
  if (message.role !== "bot" || (meta?.introduction_completed !== true && !finishedIntroduction(meta?.speaking_setup))) {
    return message.body;
  }
  const setup = meta?.speaking_setup as { language?: unknown } | undefined;
  const language = setup?.language === "en" || setup?.language === "pl" ? setup.language : locale;
  return language === "pl"
    ? "Krótkie pytania są już za nami. Następne nagranie to oficjalna próba treningowa. Po niej otrzymasz informację zwrotną."
    : "The short questions are complete. Your next recording is the official practice Take. Feedback follows it.";
}

export function activeSpeakingSetup(setup: Record<string, unknown> | undefined) {
  return finishedIntroduction(setup) ? { ...setup, step: "practice", coaching_started: true } : setup;
}

/** Old Setup replies can still have multiple actions in stored chat history. */
export function setupVisibleActions(actions: readonly ChipAction[], setup: unknown): readonly ChipAction[] {
  if (!setup || typeof setup !== "object" || !("step" in setup)) return actions;
  if (actions.includes("calendar15_rehearsal")) return ["calendar15_rehearsal"];
  switch (setup.step) {
    case "topic":
    case "audience":
    case "setting":
    case "goal":
    case "feeling":
      return [];
    case "deadline":
      return actions.filter((action) => action === "pick_talk_deadline");
    case "ready":
      return finishedIntroduction(setup) ? [] : actions.filter((action) => action === "continue_to_practice");
    case "practice":
      return actions.includes("start_first_recording") ? [] : actions.filter((action) => action === "edit_talk_setup");
    default:
      return actions;
  }
}

export function takeMicIsReady(messages: readonly LoungeMessage[], newestTakeAt?: string | null): boolean {
  const last = messages.findLast(({ kind, role, metadata }) =>
    kind === "recording_summary" || metadata?.will_voice === true || (kind === "text" && role === "bot"));
  if (!last || last.kind !== "text" || last.role !== "bot") return false;
  if (newestTakeAt && Date.parse(newestTakeAt) >= Date.parse(last.client_created_at)) return false;
  const meta = last.metadata;
  if (meta?.chat_recording_ready === "take" || finishedIntroduction(meta?.speaking_setup)) return true;
  // A Practice reply already saved by an older backend still opens a Take.
  const setup = meta?.speaking_setup as { step?: unknown } | undefined;
  return setup?.step === "practice" && coerceSuggestedActions(meta?.suggested_actions).includes("start_first_recording");
}

export function takeInvitationMic(mic: ComposerMic | undefined, start: (() => void) | undefined, locale: UiLocale,
  awaitingTake = false) {
  if (!mic || !start) return mic;
  return { ...mic, start: () => start(), label: chipLabel("start_first_recording", locale, true),
    ready: true, showLabel: true, disabled: mic.disabled || awaitingTake,
    attrs: { ...mic.attrs, "data-take-mic": "" } } satisfies ComposerMic;
}


export function offersInChatMoment(reference: CoachMomentReference | null) {
  return reference?.practise === true && reference.playback !== false && reference.intervention === "ai_audio";
}
