"use client";

import { useEffect, useMemo, useState } from "react";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { coachMomentFromMetadata, fetchCoachMoment } from "@/services/api/coachMoment";
import type { LoungeMessage } from "@/services/api/loungeMessages";
import { chatVoiceFocus } from "@/services/api/willQuestion";

function clock(ms: number, end = false) {
  const seconds = end ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function ClipReplyContext({ messages, enabled = true }: { messages: readonly LoungeMessage[]; enabled?: boolean }) {
  const locale = useUiLocale();
  const row = enabled ? messages.findLast(({ role, kind }) => role === "bot" && kind === "text") : undefined;
  const moment = useMemo(() => coachMomentFromMetadata(row?.metadata?.coach_moment), [row]);
  const voice = chatVoiceFocus(row?.metadata?.chat_voice_focus);
  const chatClip = voice?.source === "clip" && (!moment || voice.playback === true);
  const selected = chatClip ? null : moment;
  const [range, setRange] = useState<{ key: string; label: string } | null>(null);

  useEffect(() => {
    if (!selected) return;
    let current = true;
    void fetchCoachMoment({ ...selected, intervention: undefined }).then((clip) => {
      if (current && clip) setRange({ key: selected.snippet_id,
        label: `${clock(clip.startOffsetMs)}–${clock(clip.startOffsetMs + clip.durationMs, true)}` });
    }).catch(() => undefined);
    return () => { current = false; };
  }, [selected]);

  if ((!moment && !chatClip) || (chatClip && moment?.playback === true)) return null;
  const label = range?.key === selected?.snippet_id && range ? range.label
    : locale === "pl" ? "fragment nagrania" : "recording clip";
  return <p data-clip-reply-context="" className="min-w-0 truncate border-l-2 border-border px-3 py-1 text-xs text-muted-foreground">
    {locale === "pl" ? "Odpowiedź do" : "Replying to"} · {label}
  </p>;
}
