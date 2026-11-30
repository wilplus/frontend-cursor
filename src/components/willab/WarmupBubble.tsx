"use client";

import { useEffect, useState } from "react";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import type { LoungeMessage } from "@/services/api/loungeMessages";
import { fetchVvBaseline, type VvBaseline } from "@/services/api/vvBaseline";
import { wordsAlways, type LoungePlace } from "./chats/loungePlace";
import { ConversationBubble } from "./chats/TakeConversation";

const COPY = {
  en: {
    opener: "What's been on your mind lately?",
    reason: "A short chat comes first, so later takes are compared with your own voice.",
    progress: "Warm-up progress",
  },
  pl: {
    opener: "Co Ci ostatnio chodzi po głowie?",
    reason: "Najpierw krótka rozmowa, żeby późniejsze nagrania porównać z Twoim głosem.",
    progress: "Postęp rozgrzewki",
  },
};

export default function WarmupBubble({ question, progress }: { question?: string; progress: number }) {
  const copy = COPY[useUiLocale()];
  const percent = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  return <ConversationBubble>
    <div data-warmup-bubble="">
      <p>{question || copy.opener}</p>
      <p className="mt-1 text-sm text-muted-foreground">{copy.reason}</p>
      <div role="progressbar" aria-label={copy.progress} aria-valuenow={percent}
        className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-background">
        <div className="h-full rounded-full bg-foreground" style={{ width: `${percent}%` }} />
      </div>
    </div>
  </ConversationBubble>;
}

const INACTIVE: VvBaseline = { ready: false, progress: 0, recording_locked: false };

export function useWarmupStatus(signedIn: boolean, userId: string | null, sending: boolean) {
  const [saved, setSaved] = useState<{ userId: string | null; status: VvBaseline } | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    void fetchVvBaseline().then((status) => {
      if (live && status) setSaved({ userId, status });
    }).catch(() => undefined);
    return () => { live = false; };
  }, [signedIn, userId, sending]);
  return signedIn && saved?.userId === userId ? saved.status : INACTIVE;
}

export function warmupInChat(status: VvBaseline, place: LoungePlace | null,
                              hosted: string | null, own: unknown) {
  return status.recording_locked && !hosted && !own && !wordsAlways(place);
}

export function latestWarmupQuestion(active: boolean, messages: readonly LoungeMessage[]) {
  return active ? messages.findLast((message) =>
    message.role === "bot" && message.metadata?.chat_mode === "small_talk"
    && message.metadata?.vv_warmup && message.body.trim()) : undefined;
}

export function WarmupOpening({ active, question, waiting, progress }: {
  active: boolean; question?: LoungeMessage; waiting: boolean; progress: number;
}) {
  return active && !question && !waiting ? <WarmupBubble progress={progress} /> : null;
}
