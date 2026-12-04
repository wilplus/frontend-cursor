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
  | "general_speaking_advice"
  | "continue_to_practice"
  | "pick_talk_deadline"
  | "edit_talk_setup";

export const CHIP_LABEL: Record<ChipAction, string> = {
  trainings: "Your projects",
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
  general_speaking_advice: "General advice",
  continue_to_practice: "Continue to Practice",
  pick_talk_deadline: "Choose date",
  edit_talk_setup: "Change speaking date",
};

/** Fixed quick-action copy. Conversation text remains exactly as received. */
export function chipLabel(action: ChipAction, locale: UiLocale, setup = false): string {
  if (setup && action === "start_first_recording") return locale === "pl" ? "Rozpocznij nagranie" : "Start Take";
  if (action === "create_new_project") return uiText(locale, "createNewProject");
  if (action === "start_first_recording") return uiText(locale, "startFirstRecording");
  if (locale === "pl" && action === "record_short_clip") return "Nagraj krótką próbkę";
  if (locale === "pl" && action === "general_speaking_advice") return "Ogólna wskazówka";
  if (locale === "pl" && action === "include_archived_chats") return "Uwzględnij zarchiwizowane czaty";
  if (locale === "pl" && action === "focus_this_chat") return "Skup się na tym czacie";
  if (locale === "pl" && action === "use_found_recording") return "Użyj tego nagrania";
  if (locale === "pl" && action === "continue_to_practice") return "Przejdź do ćwiczeń";
  if (locale === "pl" && action === "pick_talk_deadline") return "Wybierz datę";
  if (locale === "pl" && action === "edit_talk_setup") return "Zmień termin wystąpienia";
  return CHIP_LABEL[action];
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
// no button. A no-recording reply may offer the conversational mic and
// general advice.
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
  "general_speaking_advice",
  "continue_to_practice",
  "pick_talk_deadline",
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

/** Old Setup replies can still have multiple actions in stored chat history. */
export function setupVisibleActions(actions: readonly ChipAction[], setup: unknown): readonly ChipAction[] {
  if (!setup || typeof setup !== "object" || !("step" in setup)) return actions;
  switch (setup.step) {
    case "topic":
    case "audience":
    case "goal":
      return [];
    case "deadline":
      return actions.filter((action) => action === "pick_talk_deadline");
    case "ready":
      return actions.filter((action) => action === "continue_to_practice");
    case "practice":
      return actions.includes("start_first_recording") ? ["start_first_recording"] :
        actions.filter((action) => action === "edit_talk_setup");
    default:
      return actions;
  }
}
