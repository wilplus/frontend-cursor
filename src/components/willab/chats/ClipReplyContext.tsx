"use client";

import { useEffect, useMemo, useState } from "react";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { coachMomentFromMetadata, fetchCoachMoment } from "@/services/api/coachMoment";
import type { LoungeMessage } from "@/services/api/loungeMessages";
import { chatVoiceFocus } from "@/services/api/willQuestion";
import { offersInChatMoment } from "../loungePrompts";

function clock(ms: number, end = false) {
  const seconds = end ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function clipTimeRange(startMs: number, durationMs: number) {
  return `${clock(startMs)}–${clock(startMs + durationMs, true)}`;
}

export function useClipReplyContext(messages: readonly LoungeMessage[], scope: string) {
  const key = "willab:clip-reply-dismissed:" + scope;
  const [dismissed, setDismissed] = useState<{ key: string; reply: string } | null>(null);
  const reply = messages.findLast(({ role, kind, metadata }) => role === "bot" && kind === "text" &&
    (coachMomentFromMetadata(metadata?.coach_moment) || chatVoiceFocus(metadata?.chat_voice_focus)?.source === "clip"));
  const cleared = dismissed?.key === key && (!reply || dismissed.reply === reply.client_id);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(key);
      setDismissed(saved === null ? null : { key, reply: saved });
    } catch { /* The in-memory selection still works when storage is blocked. */ }
  }, [key]);

  return {
    cleared,
    dismiss: () => {
      const replyId = reply?.client_id ?? "";
      setDismissed({ key, reply: replyId });
      try { sessionStorage.setItem(key, replyId); } catch { /* Private window. */ }
    },
    select: () => {
      setDismissed(null);
      try { sessionStorage.removeItem(key); } catch { /* Private window. */ }
    },
  };
}

export default function ClipReplyContext({ messages, enabled = true, hidePracticeOffer = false, onClear }: {
  messages: readonly LoungeMessage[]; enabled?: boolean; hidePracticeOffer?: boolean; onClear: () => void;
}) {
  const locale = useUiLocale();
  const row = enabled ? messages.findLast(({ role, kind }) => role === "bot" && kind === "text") : undefined;
  const moment = useMemo(() => coachMomentFromMetadata(row?.metadata?.coach_moment), [row]);
  const voice = chatVoiceFocus(row?.metadata?.chat_voice_focus);
  const chatClip = voice?.source === "clip" && (!moment || voice.playback === true);
  const selected = chatClip || (hidePracticeOffer && offersInChatMoment(moment)) ? null : moment;
  const [range, setRange] = useState<{ key: string; label: string } | null>(null);

  useEffect(() => {
    if (!selected) return;
    let current = true;
    void fetchCoachMoment({ ...selected, intervention: undefined }).then((clip) => {
      if (current && clip) setRange({ key: selected.snippet_id,
        label: clipTimeRange(clip.startOffsetMs, clip.durationMs) });
    }).catch(() => undefined);
    return () => { current = false; };
  }, [selected]);

  if ((!selected && !chatClip) || (chatClip && moment?.playback === true)) return null;
  const label = range?.key === selected?.snippet_id && range ? range.label
    : locale === "pl" ? "fragment nagrania" : "recording clip";
  return <div className="flex items-center border-l-2 border-border pl-3 text-xs text-muted-foreground">
    <p data-clip-reply-context="" className="min-w-0 flex-1 truncate">
      {locale === "pl" ? "Odpowiedź do" : "Replying to"} · {label}
    </p>
    <button type="button" aria-label="Clear review context" className="size-11 shrink-0" onClick={onClear}>×</button>
  </div>;
}
