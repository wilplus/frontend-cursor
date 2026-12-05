/**
 * Typed client for the willab-beta Lounge persistence store.
 *
 *   GET    /api/v2/user/lounge/messages   (BFF) → GET    /v2/user/lounge/messages
 *   POST   /api/v2/user/lounge/messages   (BFF) → POST   /v2/user/lounge/messages
 *   DELETE /api/v2/user/lounge/messages   (BFF) → DELETE /v2/user/lounge/messages
 *
 * The Lounge thread is the always-mounted science-chat home's history
 * (§3). The FE owns every bubble it renders — incl. bot turns (§7.6
 * FE-append) — and persists them here. Text-only; never audio, never the
 * coach packet, never profiled.
 */

import { getAuthToken } from "@/lib/api/auth-client";
import { bffFetch, bffOkBody } from "@/lib/api/bffFetch";
import { readNewCoachFeedback, setNewCoachFeedback } from "@/lib/willab/newCoachFeedback";
import { coachFeedbackSeenSettled } from "./coachFeedbackSeen";

export type LoungeRole = "user" | "bot" | "system";
export type LoungeKind =
  | "text"
  | "joke"
  | "status"
  | "recording_summary"
  | "insight"
  /** BE-rendered cadence beat (explore-session multi-take arc). Already
   *  localized server-side — rendered as a plain bot bubble, same as "text". */
  | "cadence"
  /** BE-inserted when an arc's best presentation becomes ready (>=3 takes +
   *  coach-published + paid). A durable, tappable card → opens
   *  BestPresentationOverlay(arc_id). Metadata carries { arc_id, topic }. */
  | "best_presentation_ready"
  /** The unpaid/unreviewed >=3-takes counterpart: the full transcript is ready
   *  (transcript text + strong sides — never a premature "best presentation").
   *  Metadata carries { arc_id, topic }. */
  | "transcript_ready"
  /** Delivery layer — one grey card per take, emitted by the coach's final
   *  "Save and Publish full analysis". Metadata carries
   *  { arc_id, take_session_id, take_index, free }. Opens the feedback page. */
  | "feedback"
  /** Delivery layer — the PURPLE ideal-text card (one per arc, after the 3
   *  feedback bubbles). Metadata carries { arc_id }. Opens the notebook. */
  | "ideal_text"
  /** One step of a Take's review, posted by the walk (founder lock
   *  2026-10-12, section 1). Metadata: take_session_id, arc_id, step,
   *  moment, attempt, author. Tapping it turns the lens back on. */
  | "walk_step";

/** Server-shared limits (keep in lockstep with the BE contract). */
export const LOUNGE_BODY_MAX = 16_000;
export const LOUNGE_BATCH_CEILING = 200;
export const LOUNGE_PAGE_SIZE = 50;

/** A message as the FE stamps it — `id` is filled by the server on persist. */
export interface LoungeMessage {
  /** Server id — present only after a round-trip. */
  id?: string;
  /** FE-generated UUID; the idempotency + dedup key (user_id, client_id). */
  client_id: string;
  role: LoungeRole;
  kind: LoungeKind;
  body: string;
  metadata?: Record<string, unknown> | null;
  /** FE-stamped ISO8601 — the ordering key that survives merge-on-signup. */
  client_created_at: string;
}

/** The fields a caller supplies; client_id + client_created_at are stamped. */
export type LoungeMessageDraft = Pick<LoungeMessage, "role" | "kind" | "body"> & {
  metadata?: Record<string, unknown> | null;
  /** Optional durable idempotency identity. Most messages mint a UUID here;
   *  lifecycle messages may supply the UUID of the thing that completed so
   *  every observer (backend, open tab, resumed tab) converges on one row. */
  clientId?: string;
  /** Restore the ordering key of an interrupted turn on a retry. */
  clientCreatedAt?: string;
};

export interface LoungeHistoryPage {
  /** ASC by client_created_at. */
  messages: LoungeMessage[];
  /** True → older messages exist before this page. */
  has_more: boolean;
  /** Pass as `before` to fetch the next-older page; null when none. */
  oldest_cursor: string | null;
  /** The read got no usable answer (network, a non-2xx answer, no
   *  session): the empty page says nothing about the thread. */
  failed?: true;
}

/**
 * Stamp a draft into a full message: a fresh `client_id` (UUID) + a
 * monotonic `client_created_at`. Body is hard-clamped to the BE ceiling so
 * a runaway paste can't trip a 422 mid-thread.
 *
 * `after`: the thread's newest time. The message sorts under it even when
 * this device's clock is behind the server's, so what is added to the chat
 * shows under what is already there (founder 2026-10-20).
 */
export function stampLoungeMessage(draft: LoungeMessageDraft, after: string | null = null): LoungeMessage {
  return {
    client_id:
      draft.clientId ??
      (typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.round(Math.random() * 1e9)}`),
    client_created_at: draft.clientCreatedAt ?? stampAfter(after),
    role: draft.role,
    kind: draft.kind,
    body: draft.body.slice(0, LOUNGE_BODY_MAX),
    metadata: draft.metadata ?? null,
  };
}

/** Now, or one millisecond after `after` when that is later. */
export function stampAfter(after: string | null): string {
  const now = Date.now();
  const last = after ? Date.parse(after) : Number.NaN;
  return new Date(Number.isFinite(last) && last + 1 > now ? last + 1 : now).toISOString();
}

/** The newest `client_created_at` among `messages`, or null. */
export function newestStamp(messages: readonly Pick<LoungeMessage, "client_created_at">[]): string | null {
  let newest: string | null = null;
  let newestMs = Number.NEGATIVE_INFINITY;
  for (const m of messages) {
    const ms = Date.parse(m.client_created_at);
    if (Number.isFinite(ms) && ms > newestMs) {
      newestMs = ms;
      newest = m.client_created_at;
    }
  }
  return newest;
}

/** Split a list into batches no larger than the BE's 200/POST ceiling. */
export function chunkLoungeMessages(
  messages: LoungeMessage[],
  size: number = LOUNGE_BATCH_CEILING
): LoungeMessage[][] {
  const out: LoungeMessage[][] = [];
  for (let i = 0; i < messages.length; i += size) {
    out.push(messages.slice(i, i + size));
  }
  return out;
}

const ENDPOINT = "/api/v2/user/lounge/messages";

async function authHeaders(): Promise<Record<string, string> | null> {
  const token = await getAuthToken();
  if (!token) return null;
  return { Authorization: `Bearer ${token}` };
}

/**
 * Fetch one page of history. `before` (an `oldest_cursor`) pages older.
 * Soft-fails to an empty page on any error — the Lounge mount must never
 * be blocked by a history fetch (mirrors the BE's own soft-fail) — marked
 * `failed`, so a read again keeps what is on screen.
 */
export async function fetchLoungeHistory(opts?: {
  target?: { id: string; thread: string };
  passive?: boolean;
  limit?: number;
  before?: string;
  /** No answer within this long counts as no answer (`failed`). */
  timeoutMs?: number;
  /** A host's chat that takes Takes: only that chat's rows (backend N648
   *  item 8; the person's own rows of a Take made there). */
  chat?: string | null;
  own?: string;
}): Promise<LoungeHistoryPage> {
  const empty: LoungeHistoryPage = {
    messages: [],
    has_more: false,
    oldest_cursor: null,
  };
  const qs = new URLSearchParams();
  qs.set("limit", String(opts?.limit ?? LOUNGE_PAGE_SIZE));
  if (opts?.target) {
    qs.set("target", opts.target.id);
    qs.set("thread", opts.target.thread);
  }
  if (opts?.before) qs.set("before", opts.before);
  if (opts?.chat) qs.set("chat", opts.chat);
  else if (opts?.own) qs.set("own", opts.own);

  const data = (await bffOkBody(`${ENDPOINT}?${qs.toString()}`, {
    cache: "no-store",
    timeoutMs: opts?.timeoutMs ?? 10_000,
  })) as
    | (LoungeHistoryPage & { new_coach_feedback?: unknown })
    | null;
  if (!data || !Array.isArray(data.messages)) return { ...empty, failed: true };
  // The newest page carries the Ideal Text bubble's "new", one yes/no per
  // project (D-FW-19; backend 0439). Absent or unreadable: what is known
  // stays, never a guess.
  if (!opts?.before && !opts?.chat && !opts?.own && !opts?.passive) {
    const fresh = readNewCoachFeedback(data.new_coach_feedback);
    if (fresh) setNewCoachFeedback(fresh);
  }
  return {
    // A personal page is already filtered by the server, including old Take rows
    // whose project is known only through their recording session.
    messages: opts?.own ? data.messages.map(row => {
      const meta = row.metadata;
      return !meta?.chat_id && !meta?.arc_id && (meta?.take_session_id || meta?.session_id)
        ? { ...row, own_chat_id: opts.own } : row;
    }) : data.messages,
    has_more: data.has_more === true,
    oldest_cursor: data.oldest_cursor ?? null,
  };
}

/**
 * Batch-append messages (also the merge-on-signup path — same endpoint).
 * Caller is responsible for chunking to ≤200; `appendAllLoungeMessages`
 * does that automatically. Returns the persisted rows (with server ids).
 */
export async function appendLoungeMessages(
  messages: LoungeMessage[]
): Promise<LoungeMessage[]> {
  if (messages.length === 0) return [];
  const headers = await authHeaders();
  if (!headers) throw new Error("Not authenticated");

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? `Lounge append failed (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as { messages: LoungeMessage[] };
  return data.messages ?? [];
}

/** Append any number of messages, auto-chunked to the BE batch ceiling. */
export async function appendAllLoungeMessages(
  messages: LoungeMessage[]
): Promise<LoungeMessage[]> {
  const persisted: LoungeMessage[] = [];
  for (const batch of chunkLoungeMessages(messages)) {
    persisted.push(...(await appendLoungeMessages(batch)));
  }
  return persisted;
}

/** Clear the whole server thread (§3.14 user-deletable). */
export async function clearLoungeThread(): Promise<void> {
  await bffFetch(ENDPOINT, { method: "DELETE" });
}

/**
 * Read the Ideal Text bubbles' "new" again (D-FW-19): the newest page, one
 * row long, carries it. Called when the text closes; it waits for the walk's
 * shows to land first. Best-effort, like every history read.
 */
export async function refreshNewCoachFeedback(): Promise<void> {
  await coachFeedbackSeenSettled();
  await fetchLoungeHistory({ limit: 1 });
}
