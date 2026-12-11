/**
 * The speaker's view of one written support (N782, N785).
 *
 * The ladder decides. The chat shows the sentence, the line before, the
 * target line, and the offer. A measure, a cause, and a decision are not
 * copied onto a message.
 */

import { bffOkBody } from "@/lib/api/bffFetch";
import { stableUuid } from "@/lib/willab/walkThread";
import type { LoungeMessageDraft } from "@/services/api/loungeMessages";

export const TREMBLE_SKIP = "willab-tremble-skip";

const SUPPORTS = ["coaching", "rephrase", "praise", "plain_retry"] as const;

export type TrembleSupport = {
  take_id: string;
  moment_id: string;
  support: (typeof SUPPORTS)[number];
  text: string;
  lead_in: string;
  target_line: string;
  offer: string;
  after_skip: string;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** The fields the chat may keep. Anything else on the payload is dropped. */
export function speakerView(raw: unknown): TrembleSupport | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const support = SUPPORTS.find((kind) => kind === row.support);
  const line = text(row.text);
  const target = text(row.target_line);
  const offer = text(row.offer);
  const after = text(row.after_skip);
  const take = text(row.take_id);
  const moment = text(row.moment_id);
  if (!support || !line || !target || !offer || !after || !take || !moment) return null;
  return {
    take_id: take, moment_id: moment, support, text: line,
    lead_in: text(row.lead_in), target_line: target, offer, after_skip: after,
  };
}

export function praiseView(raw: unknown): { text: string } | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const line = text(row.text);
  if (row.support !== "praise" || !line) return null;
  return { text: line };
}

export function skipView(raw: unknown): { text: string; support: TrembleSupport | null } | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const line = text(row.text);
  if (!line) return null;
  return { text: line, support: speakerView(row.support) };
}

export function supportClientId(takeId: string, momentId: string, again = false): string {
  return stableUuid(`tremble-support:${takeId}:${momentId}${again ? ":again" : ""}`);
}

export function supportDraft(arcId: string, takeId: string, takeIndex: number, view: TrembleSupport, again = false): LoungeMessageDraft {
  return {
    clientId: supportClientId(takeId, view.moment_id, again),
    role: "bot", kind: "text", body: `${view.text}\n\n${view.offer}`,
    metadata: {
      arc_id: arcId, take_session_id: takeId, take_index: takeIndex,
      project_chat: true, take_exchange: false, after_skip: view.after_skip,
      chat_practice: { tool: "tremble", words: view.target_line, lead_in: view.lead_in },
      coach_moment: {
        arc_id: arcId, take_session_id: takeId, snippet_id: view.moment_id,
        practise: true, playback: true,
      },
    },
  };
}

export function trembleOf(message: { role?: string; metadata?: Record<string, unknown> | null }): { words: string; leadIn: string } | null {
  const raw = message.metadata?.chat_practice;
  if (message.role !== "bot" || !raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const words = text(row.words);
  if (row.tool !== "tremble" || !words) return null;
  return { words, leadIn: text(row.lead_in) };
}

export function isBoundTremble(
  spoken: { practiceReplyId?: string; turnId?: string; receipt?: string } | undefined,
  messages: readonly { client_id: string; role?: string; metadata?: Record<string, unknown> | null }[],
): boolean {
  const replyId = spoken?.practiceReplyId;
  if (!replyId || !spoken?.turnId || !spoken.receipt) return false;
  const offer = messages.find((row) => row.client_id === replyId);
  return Boolean(offer && trembleOf(offer));
}

export function micIsTrying(
  guided: unknown,
  replyId: string | undefined,
  messages: readonly { client_id: string; role?: string; metadata?: Record<string, unknown> | null }[],
): boolean {
  if (guided) return true;
  const row = replyId ? messages.find((item) => item.client_id === replyId) : undefined;
  return Boolean(row && trembleOf(row));
}

/** The highlighted mic's existing name, or the ordinary one. */
export function boundMicLabel(trying: boolean, locale: "en" | "pl", ordinary: string): string {
  if (!trying) return ordinary;
  return locale === "pl" ? "Nagraj próbę" : "Record a try";
}

export function requestTrembleSkip(replyId: string): void {
  if (typeof window === "undefined" || !replyId) return;
  window.dispatchEvent(new CustomEvent(TREMBLE_SKIP, { detail: replyId }));
}

function path(arcId: string, rest = ""): string {
  return `/api/v2/explore/arc/${encodeURIComponent(arcId)}/tremble-support${rest}`;
}

export async function fetchTrembleSupport(arcId: string, takeId: string): Promise<TrembleSupport | null> {
  const body = await bffOkBody(`${path(arcId)}?take_session_id=${encodeURIComponent(takeId)}`, { cache: "no-store" });
  if (!body || typeof body !== "object") return null;
  return speakerView((body as { support?: unknown }).support);
}

export async function postTrembleSkip(arcId: string, takeId: string): Promise<{ text: string; support: TrembleSupport | null } | null> {
  const body = await bffOkBody(path(arcId, "/skip"), {
    method: "POST", json: { take_session_id: takeId }, cache: "no-store",
  });
  return skipView(body);
}

export async function postTrembleTry(arcId: string, takeId: string, receipt: string): Promise<{ text: string } | null | undefined> {
  const body = await bffOkBody(path(arcId, "/try"), {
    method: "POST", json: { take_session_id: takeId, voice_receipt: receipt }, cache: "no-store",
  });
  if (!body || typeof body !== "object") return undefined;
  return praiseView(body);
}
