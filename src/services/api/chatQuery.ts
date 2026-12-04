/**
 * Chat-query client. Branches the wire format based on whether the
 * caller has an audio blob to ship alongside the question:
 *
 *  - audioBlob present → `multipart/form-data` POST. Backend BE-3
 *    pulls `audio_file` out for silent acoustic analysis. The user's
 *    `question` field is the Web Speech transcript — what they see in
 *    the input field IS what gets sent (prompt C4); the audio is for
 *    metrics only, never re-transcribed for display.
 *
 *  - audioBlob absent → plain `application/json` POST. This is the
 *    pre-existing wire shape the BFF has handled since the original
 *    Q&A endpoint shipped (prompt C1); typed-only sends MUST continue
 *    to use this path so today's chat traffic doesn't change format
 *    overnight.
 *
 * `transcript_source: "web_speech"` is included on the multipart leg
 * so the backend can distinguish "user already saw this string" vs
 * "Whisper transcribed it server-side and the user has no anchor for
 * it". The display contract (C4) is voided if backend ever swaps that
 * value silently.
 */

import { getAuthToken } from "@/lib/api/auth-client";
import { openOwnChatNow } from "@/components/willab/chats/loungePlace";
import { guestOwnerHeaders } from "./projects";

export interface ChatHistoryEntry {
  role: "user" | "assistant";
  content: string;
  /** Only the project identity travels with the rendered words. */
  metadata?: { arc_id?: string; project_chat?: true };
}

export interface ChatQueryArgs {
  question: string;
  voiceReceipt?: string;
  /** Which of the ring's three chats the turn was typed in (backend #1933):
   *  both rows of the turn are stamped with it. Absent: as before. */
  place?: string | null;
  history?: ChatHistoryEntry[];
  /** "screen": `history` is every bubble the Lounge draws, in its order,
   *  cards and asks included (founder 2026-10-20); the backend reads it in
   *  place of the stored thread. Absent: plain chat turns. */
  historySource?: "screen";
  audioBlob?: Blob | null;
  durationSec?: number | null;
  /**
   * Optional session id — when present the backend can scope KB
   * lookups (and acoustic-metric attribution) to this session. Kept
   * optional because anonymous-funnel callers don't have one.
   */
  sessionId?: string | null;
  /** Explicit project for an answer under that project's open Take question. */
  projectId?: string | null;
  /**
   * #2 — server-owned persistence. When true the BACKEND writes this turn
   * (user + bot) into the signed-in lounge thread; the FE then shows the bot
   * turn optimistically WITHOUT persisting it itself (one writer, no dupes).
   * Pass the optimistic USER message's client_id + client_created_at so the
   * BE writes the user turn idempotently (the server dedups on user_id +
   * client_id). Omit (anonymous) → BE does not persist; the FE keeps its local
   * thread.
   */
  persist?: boolean;
  clientId?: string | null;
  clientCreatedAt?: string | null;
  /** Explicit state for deterministic new-deck routing. This is UX context,
   * never authorization; recording endpoints still enforce project ownership. */
  presentationContext?: {
    has_current_project: boolean;
    completed_takes: number;
    has_pdf: boolean;
    speaking_setup_slides?: string[];
    speaking_setup_intro?: boolean;
    /** Where a project chat turn should appear after it has been saved. */
    take_exchange?: boolean;
    live_take_feedback?: boolean;
    clip_reference?: "selected" | "cleared";
    review_focus?: {
      step: "feedback" | "practise" | "ideal";
      slide_index?: number;
      snippet_id?: string;
    };
  };
}

/**
 * Shape we expect back from /v2/chat/query. Fields are all optional
 * because (a) the backend's contract is to return SOMETHING usable on
 * any 2xx, with empty fields rather than a 4xx, and (b) FE Prompts
 * shipped in different orders may add fields out of band — keep this
 * shape forward-compatible by only typing what we actively read.
 */
export interface ChatQueryResponse {
  terminal?: boolean;
  outcome?: "reply" | "structured" | "recoverable_error";
  retryable?: boolean;
  failure?: { code: string; retryable: boolean; timeout?: boolean } | null;
  answer?: string;
  /** RULE F (server-side split) — the answer pre-split into render-ready bubbles.
   *  Authoritative over `answer`; render each 1:1. Absent → split `answer`. */
  bubbles?: string[];
  error?: string;
  /**
   * Per-turn record-intent signal — true when the BE wants the composer mic
   * revealed for this turn. Hidden (false) by default. Per-turn, never cache.
   * Co-arrives with suggested_action="record_again" on record-redirect turns.
   */
  show_record_ui?: boolean;
  /**
   * S1 (wave-3 B-1) — the BE classifies the user's ask into ONE quick action
   * so the FE renders the single matching button under the reply.
   * null / absent → no button. Per-turn signal — caller should NOT cache.
   */
  suggested_action?: "trainings" | "record_again" | null;
  /** Project-boundary replies sometimes require a deliberate pair of choices. */
  suggested_actions?: string[];
  /** Explicit, versioned product destination. Copy never controls routing. */
  product_action?: import("@/lib/productDiscovery").ProductAction;
  /** The Lounge offer the chat opened this turn ("whatsapp", "install"),
   *  signed-in only. The backend already stored its bubble after the reply. */
  offer?: string | null;
  /** The latest Take's Ideal Text card the chat opened this turn (founder
   *  2026-10-16, "show me my latest take"): the BE stored the same row the
   *  server posts when a text is ready; the Lounge shows it under the
   *  answer, and a tap opens that Take's text. */
  take_card?: { arc_id: string; version?: number | null; topic?: string | null } | null;
  /** True only when the backend durably stored the signed-in bot turn. */
  persisted?: boolean;
  persisted_client_id?: string;
  own_chat_title?: string;
  /** What the backend stored on its reply row; `whatsapp: "check"` with the
   *  `phone` when a full number was typed under the WhatsApp ask (backend
   *  N235: its code comes next), "invalid" without its country code. */
  row_metadata?: Record<string, unknown> | null;
  /** The turn passed the Take's ask and the message after the Take is now
   *  under the reply (founder 2026-10-20, one action at a time): read the
   *  thread again. */
  after_take?: boolean;
  /** Optional stress-contrast block (BE-3). null / absent → omit
   *  the contrast card entirely per prompt C7. */
  contrast?: ChatQueryContrast | null;
}

export interface ChatQueryContrast {
  samples?: {
    official?: { wpm?: number | null; pitch_hz?: number | null } | null;
    casual?: { wpm?: number | null; pitch_hz?: number | null } | null;
  } | null;
  deltas?: ChatQueryContrastDelta[];
}

export interface ChatQueryContrastDelta {
  metric: string;
  delta: number;
  unit?: string | null;
  /** Positive = degrades-under-pressure per the prompt's sign convention
   *  (official > casual). Caller renders +/- accordingly. */
  direction?: "up" | "down" | "neutral";
}

const ENDPOINT = "/api/v2/chat/query";
export const CHAT_QUERY_TIMEOUT_MS = 45_000;

/** Who is asking: the guest owner token as always, and, signed in, the
 *  session's Bearer, so the BFF need not ask Supabase Auth who this is
 *  before it forwards the turn (getAccessToken in api/_lib/backend.ts). */
async function askerHeaders(): Promise<Record<string, string>> {
  const token = await getAuthToken();
  return token
    ? { ...guestOwnerHeaders(), Authorization: `Bearer ${token}` }
    : guestOwnerHeaders();
}

/**
 * Thrown when the BFF returns a non-2xx. Carries the HTTP status so
 * callers can distinguish a real auth/network/server failure from a
 * 2xx-with-empty-answer (which is the librarian's "didn't catch
 * that" deflection branch and should render the persona fallback,
 * NOT a network-error message). Pre-fix this code was reading 401
 * bodies as "empty answer" and firing the persona fallback on auth
 * failures — exactly the bug the §3 anonymous-Lounge ask uncovered.
 */
export class ChatQueryRequestError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, code?: string, message?: string) {
    super(message ?? `chat-query failed: HTTP ${status}`);
    this.name = "ChatQueryRequestError";
    this.status = status;
    this.code = code;
  }
}

export async function postChatQuery(
  args: ChatQueryArgs,
): Promise<ChatQueryResponse> {
  let res: Response;
  let data: (ChatQueryResponse & { code?: string }) | Record<string, never>;
  const asker = await askerHeaders();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CHAT_QUERY_TIMEOUT_MS);
  try {
    if (args.audioBlob) {
      const form = new FormData();
      form.append("question", args.question);
      if (args.history) form.append("history", JSON.stringify(args.history));
      if (args.historySource) form.append("history_source", args.historySource);
      if (args.presentationContext) {
        form.append(
          "presentation_context",
          JSON.stringify(args.presentationContext),
        );
      }
      if (args.sessionId) form.append("session_id", args.sessionId);
      if (args.projectId) form.append("arc_id", args.projectId);
      if (args.place) form.append("place", args.place);
      form.append("audio_file", args.audioBlob, "casual.webm");
      form.append("transcript_source", "web_speech");
      if (args.durationSec != null) {
        form.append("audio_duration_sec", String(args.durationSec));
      }
      if (args.persist) {
        form.append("persist", "true");
        if (args.clientId) form.append("client_id", args.clientId);
        if (args.clientCreatedAt) {
          form.append("client_created_at", args.clientCreatedAt);
        }
      }
      res = await fetch(ENDPOINT, {
        method: "POST",
        body: form,
        headers: asker,
        credentials: "include",
        signal: controller.signal,
      });
    } else {
      // No audio → existing JSON path, unchanged from today.
      res = await fetch(ENDPOINT, {
        method: "POST",
        // A guest's acceptance lives on their guest identity until they sign
        // up (projects.ts); without it the processing gate refuses the turn.
        headers: { "Content-Type": "application/json", ...asker },
        body: JSON.stringify({
          question: args.question,
          voice_receipt: args.voiceReceipt,
          history: args.history,
          history_source: args.historySource,
          session_id: args.sessionId,
          arc_id: args.projectId,
          presentation_context: args.presentationContext,
          place: args.place || undefined,
          // The speaker's own chat the turn is typed in (backend N700).
          own_chat: openOwnChatNow() ?? undefined,
          // #2 — server-owned persistence (signed-in only). The BE dedups the
          // user turn on client_id; absent → BE does not persist this turn.
          persist: args.persist ? true : undefined,
          client_id: args.persist ? (args.clientId ?? undefined) : undefined,
          client_created_at: args.persist
            ? (args.clientCreatedAt ?? undefined)
            : undefined,
        }),
        credentials: "include",
        signal: controller.signal,
      });
    }

    data = (await res.json().catch(() => ({}))) as
      | (ChatQueryResponse & { code?: string })
      | Record<string, never>;
  } catch (err) {
    if (controller.signal.aborted) {
      throw new ChatQueryRequestError(408, "CHAT_TIMEOUT", "Chat reply timed out");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }

  // Anything non-2xx is a transport / auth / server failure — let the
  // caller's catch block decide how to surface it (typically a
  // "having trouble reaching the lab" message). 2xx with empty
  // `answer` is intentionally still a 2xx — that's the librarian's
  // own "didn't catch that" branch and renders the persona fallback.
  if (!res.ok) {
    throw new ChatQueryRequestError(
      res.status,
      data.code,
      typeof data.error === "string" ? data.error : undefined,
    );
  }

  return data as ChatQueryResponse;
}
