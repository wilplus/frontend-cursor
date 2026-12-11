"use client";

import { useEffect, useRef } from "react";
import { SKIP } from "@/lib/willab/leaveWords";
import { stableUuid } from "@/lib/willab/walkThread";
import type { LoungeMessage, LoungeMessageDraft } from "@/services/api/loungeMessages";
import {
  TREMBLE_SKIP,
  fetchTrembleSupport,
  postTrembleSkip,
  postTrembleTry,
  supportClientId,
  supportDraft,
  trembleOf,
  type TrembleSupport,
} from "@/services/api/trembleSupport";

const RETRY_DELAYS = [2_000, 5_000, 12_000];
const busy = new Set<string>();

type Save = (draft: LoungeMessageDraft) => Promise<void>;

function placeOf(message: LoungeMessage) {
  const meta = message.metadata ?? {};
  const moment = meta.coach_moment;
  const snippet = moment && typeof moment === "object" ? (moment as { snippet_id?: unknown }).snippet_id : "";
  return {
    arcId: typeof meta.arc_id === "string" ? meta.arc_id : "",
    takeId: typeof meta.take_session_id === "string" ? meta.take_session_id : "",
    takeIndex: typeof meta.take_index === "number" ? meta.take_index : 0,
    afterSkip: typeof meta.after_skip === "string" ? meta.after_skip : "",
    momentId: typeof snippet === "string" ? snippet : "",
  };
}

function placed(message: LoungeMessage, extra: Record<string, unknown>) {
  const place = placeOf(message);
  return {
    arc_id: place.arcId, take_session_id: place.takeId, take_index: place.takeIndex,
    project_chat: true, take_exchange: false, ...extra,
  };
}

export async function deliverTrembleSkip(offer: LoungeMessage, rows: readonly LoungeMessage[], save: Save): Promise<boolean> {
  const place = placeOf(offer);
  if (!place.arcId || !place.takeId || !trembleOf(offer) || busy.has(offer.client_id)) return false;
  if (rows.some((row) => row.metadata?.tremble_skip_of === offer.client_id)) return false;
  busy.add(offer.client_id);
  try {
    const answer = await postTrembleSkip(place.arcId, place.takeId);
    const line = answer?.text || place.afterSkip;
    if (!line) return false;
    const close = !answer?.support;
    await save({
      clientId: stableUuid(`tremble-skip:${offer.client_id}`),
      role: "user", kind: "text", body: SKIP,
      metadata: placed(offer, { tremble_skip_of: offer.client_id }),
    });
    await save({
      clientId: stableUuid(`tremble-after-skip:${offer.client_id}`),
      role: "bot", kind: "text", body: line,
      metadata: placed(offer, close ? { chat_practice_resolution: { keep_offer: false } } : {}),
    });
    if (answer?.support) await save(supportDraft(place.arcId, place.takeId, place.takeIndex, answer.support, true));
    return true;
  } finally {
    busy.delete(offer.client_id);
  }
}

type SpokenTry = {
  text: string; turnId?: string; receipt?: string; durationMs: number;
  practiceReplyId?: string; audio?: Blob;
};

/** Record a bound try, or null when this send is an ordinary message. */
export async function sendBoundTremble(
  spoken: SpokenTry | undefined,
  messages: readonly LoungeMessage[],
  save: Save,
  gate: { userId: string | null; thinking: boolean; sending: boolean; ready: boolean },
  hold: (held: boolean) => void,
  prepare: () => Promise<void>,
  current: () => boolean,
  follow: () => void,
): Promise<boolean | null> {
  const replyId = spoken?.practiceReplyId;
  const offer = replyId ? messages.find((row) => row.client_id === replyId) : undefined;
  if (!offer || !spoken?.turnId || !spoken.receipt || !trembleOf(offer)) return null;
  if (gate.thinking || gate.sending || !gate.ready || !gate.userId) return false;
  hold(true);
  try {
    await prepare();
    if (!current()) return false;
    follow();
    return await deliverTrembleTry(offer, {
      text: spoken.text, turnId: spoken.turnId, receipt: spoken.receipt, durationMs: spoken.durationMs,
    }, messages, save);
  } catch {
    return false;
  } finally {
    hold(false);
  }
}

export async function deliverTrembleTry(
  offer: LoungeMessage,
  spoken: { text: string; turnId: string; receipt: string; durationMs: number },
  rows: readonly LoungeMessage[],
  save: Save,
): Promise<boolean> {
  const place = placeOf(offer);
  if (!place.arcId || !place.takeId || !spoken.receipt || !trembleOf(offer) || busy.has(spoken.turnId)) return false;
  if (rows.some((row) => row.metadata?.tremble_try_of === offer.client_id)) return true;
  busy.add(spoken.turnId);
  try {
    const praise = await postTrembleTry(place.arcId, place.takeId, spoken.receipt);
    if (praise === undefined) return false;
    await save({
      clientId: spoken.turnId, role: "user", kind: "text", body: spoken.text,
      metadata: placed(offer, {
        tremble_try_of: offer.client_id, will_voice: true, voice_clip: true,
        duration_ms: spoken.durationMs, chat_practice_reply_id: offer.client_id,
      }),
    });
    const close = { chat_practice_resolution: { keep_offer: false } };
    if (praise) {
      await save({
        clientId: stableUuid(`tremble-praise:${spoken.turnId}`),
        role: "bot", kind: "text", body: praise.text,
        metadata: placed(offer, {
          ...close,
          chat_voice_focus: { source: "clip", turn_id: spoken.turnId, playback: true },
        }),
      });
    } else {
      await save({
        clientId: stableUuid(`tremble-tried:${spoken.turnId}`),
        role: "bot", kind: "text", body: "",
        metadata: placed(offer, close),
      });
    }
    return true;
  } finally {
    busy.delete(spoken.turnId);
  }
}

export function useTrembleReplies(rows: readonly LoungeMessage[], save: Save) {
  const latest = useRef({ rows, save });
  latest.current = { rows, save };
  useEffect(() => {
    const onSkip = (event: Event) => {
      const replyId = (event as CustomEvent<unknown>).detail;
      if (typeof replyId !== "string") return;
      const { rows: current, save: keep } = latest.current;
      const offer = current.find((row) => row.client_id === replyId);
      if (offer) void deliverTrembleSkip(offer, current, keep);
    };
    window.addEventListener(TREMBLE_SKIP, onSkip);
    return () => window.removeEventListener(TREMBLE_SKIP, onSkip);
  }, []);
}

function missingSupport(rows: readonly LoungeMessage[], takeId: string, view: TrembleSupport): TrembleSupport | null {
  const first = supportClientId(takeId, view.moment_id, false);
  const second = supportClientId(takeId, view.moment_id, true);
  if (rows.some((row) => row.client_id === second)) return null;
  if (!rows.some((row) => row.client_id === first)) return view;
  const skipped = rows.some((row) => row.client_id === stableUuid(`tremble-after-skip:${first}`));
  return skipped ? view : null;
}

/** Save the Take's support once. A later edit of Will's text does not rewrite it. */
export function useTrembleSupport(
  arcId: string, takeId: string | undefined, takeIndex: number | undefined,
  rows: readonly LoungeMessage[], save: Save, enabled: boolean,
) {
  useTrembleReplies(rows, save);
  const latest = useRef({ rows, save });
  latest.current = { rows, save };
  useEffect(() => {
    if (!enabled || !arcId || !takeId || !takeIndex) return;
    const session = takeId;
    const index = takeIndex;
    let active = true;
    let timer: number | undefined;
    const asked = new Set<string>();

    async function deliver(attempt: number) {
      let pending = false;
      try {
        const support = await fetchTrembleSupport(arcId, session);
        if (!active || !support) pending = !support;
        else {
          const again = latest.current.rows.some((row) => row.client_id === supportClientId(session, support.moment_id, false));
          const view = missingSupport(latest.current.rows, session, support);
          const id = supportClientId(session, support.moment_id, again);
          if (view && !asked.has(id)) {
            asked.add(id);
            try {
              await latest.current.save(supportDraft(arcId, session, index, view, again));
            } catch {
              asked.delete(id);
              pending = true;
            }
          }
        }
      } catch {
        pending = true;
      }
      if (active && pending && attempt < RETRY_DELAYS.length) {
        timer = window.setTimeout(() => void deliver(attempt + 1), RETRY_DELAYS[attempt]);
      }
    }

    void deliver(0);
    return () => {
      active = false;
      if (timer) window.clearTimeout(timer);
    };
  }, [enabled, arcId, takeId, takeIndex]);
}
