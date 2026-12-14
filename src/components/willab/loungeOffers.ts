import type { LoungeMessage, LoungeMessageDraft } from "@/services/api/loungeMessages";

/* -------------------------------------------------------------------------- */
/*  loungeOffers — the Lounge's actionable "offers" as durable thread entries  */
/*                                                                            */
/*  Will's asks and the legacy bad-joke offer (F7) are no longer transient      */
/*  footer popups: each is appended to the Lounge thread as a                   */
/*  real, persisted bubble (kind "text" + a metadata discriminator, so it rides */
/*  the existing lounge_messages contract with no new BE kind). The bubble is   */
/*  clickable — re-opening it re-arms its action pair in the footer — and its    */
/*  resolution is registered in the thread like any other turn.                 */
/*                                                                            */
/*  The action buttons themselves live in the footer (replacing the record CTA  */
/*  while an offer is open); button labels stay with that UI. Here we own only  */
/*  the persisted shape + the prompt copy. Notifications (the next visit's      */
/*  WhatsApp ask, the CEO panel's asks) are never offers: they come in the bar  */
/*  at the top (NoticeBar.tsx, backend N391). An old thread's install,          */
/*  consent, promo or lesson bubble is plain text now, as "credit" is.          */
/* -------------------------------------------------------------------------- */

/** The credit gate ("credit") is GONE with the credits system (founder
 *  2026-07-31). It was already unreachable: the BE hardcodes
 *  `can_start_analysis: True` ("every arc records/analyzes/sends free"), so the
 *  gate could not fire. Legacy `offer: "credit"` bubbles in old threads still
 *  render as ordinary bot text, which is exactly what the fallback was for. */
export type OfferType =
  | "whatsapp"
  | "joke"
  | "feedback_check"
  | "voice_notebook"
  | "sales_step"
  | "your_why"
  | "strengths";

const OFFER_TYPES: readonly OfferType[] = [
  "whatsapp",
  "joke",
  "feedback_check",
  "voice_notebook",
  "sales_step",
  "your_why",
  "strengths",
];

/** The bubble prompt persisted as the message body. No em-dashes (house style). */
export const OFFER_PROMPT: Record<OfferType, string> = {
  // WhatsApp (founder 2026-10-12): the form Will opens when asked in the chat;
  // the same words head the bar's WhatsApp ask (NoticeBar.tsx, N391).
  // Simplified by the founder in chat, 2026-10-20. Mirrored verbatim in the
  // backend's services/chat_app_context.py OFFER_PROMPTS.
  whatsapp: "Want a WhatsApp when your coach replies? Add your number.",
  // "Did this feedback help you?" (WIL-74, founder 2026-10-19): written by
  // the backend after a Take's closing summary; this is only the fallback.
  // Simplified by the founder in chat, 2026-10-20 (backend COPY["ask"]).
  feedback_check: "Did this help?",
  // The founder's voice notebook (Will learning plan, step 1; words signed
  // 2026-10-20): asked before the first note. Backend COPY["ask"] in
  // services/voice_notebook.py; this is only the fallback.
  // N411 (signed 2026-11-03): the intro and the three lines are drawn above
  // it (NotebookPrivacy.tsx).
  voice_notebook: "Do you understand the rules and want this feature on?",
  sales_step: "Which step did it stall at?",
  // Your why (backend N255 Q1, signed N258): Not now | Start after the first
  // goal. Backend COPY["ask_more"] in services/your_why.py; the fallback.
  your_why: "Three short questions. Say or type your answers.",
  // Strengths (backend N241 N2, signed N258): Not now | Look. Backend
  // COPY["head"] in services/strengths.py; this is only the fallback.
  strengths: "We spotted a strength!",
  joke:
    "I'm just a simple system, but I noticed you weren't feeling great before this presentation. Want me to crack a joke?",
};

/** Build the persisted offer message. role "bot" so a fallback render (if the
 *  metadata is ever stripped) still reads as an ordinary Will bubble. */
export function offerDraft(type: OfferType, body?: string): LoungeMessageDraft {
  return {
    role: "bot",
    kind: "text",
    body: body || OFFER_PROMPT[type],
    metadata: { offer: type },
  };
}

/** Defensive reader — metadata crosses the wire as Record<unknown>. Returns the
 *  offer type for an offer message, or null for any ordinary message. */
export function readOfferType(
  metadata: Record<string, unknown> | null | undefined
): OfferType | null {
  const v = metadata?.offer;
  return typeof v === "string" && (OFFER_TYPES as readonly string[]).includes(v)
    ? (v as OfferType)
    : null;
}

/** True when the thread already carries an offer of this type — the reload /
 *  re-trigger dedup guard so we never append the same offer twice. */
export function hasOffer(
  messages: Pick<LoungeMessage, "metadata">[],
  type: OfferType
): boolean {
  return messages.some((m) => readOfferType(m.metadata) === type);
}

/** How far back the chat looks for its newest ask (the backend's
 *  chat_app_context._ASK_LOOKBACK). */
const ASK_LOOKBACK = 24;

/** The newest ask the chat shows (messages in the order it draws them), or
 *  null. An ask already showing last is not asked again (founder
 *  2026-10-20): the reply that opens it opens its form. */
export function newestAsk(messages: readonly Pick<LoungeMessage, "metadata">[]): OfferType | null {
  for (let i = messages.length - 1; i >= Math.max(0, messages.length - ASK_LOOKBACK); i -= 1) {
    const type = readOfferType(messages[i].metadata);
    if (type) return type;
  }
  return null;
}
