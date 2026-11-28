"use client";

import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import type { VvBaseline } from "@/services/api/vvBaseline";

const COPY = {
  en: {
    opener: "What's been on your mind lately?",
    lock: "A short chat comes first, so later takes are compared with your own voice.",
    skip: "Skip",
    bar: "Warm-up",
  },
  pl: {
    opener: "Co Ci ostatnio chodzi po głowie?",
    lock: "Najpierw krótka rozmowa, żeby późniejsze nagrania porównać z Twoim głosem.",
    skip: "Pomiń",
    bar: "Rozgrzewka",
  },
};

/** Step 4 and 5. The bar, the reason recording waits, and a skip. */
export default function WarmupBar({ status, onSkip }: {
  status: VvBaseline; onSkip: (word: string) => void;
}) {
  const copy = COPY[useUiLocale()];
  if (status.ready && !status.recording_locked) return null;
  return <div className="mb-2 px-4" data-warmup-bar>
    {!status.ready ? <p className="mb-2 text-center text-[13px] text-muted-foreground">{copy.opener}</p> : null}
    {status.recording_locked ? <p className="mb-2 text-center text-[13px] leading-relaxed">{copy.lock}</p> : null}
    {!status.ready ? <div className="mx-auto mb-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted" aria-label={copy.bar}>
      <div className="h-full bg-foreground" style={{ width: `${Math.round(status.progress * 100)}%` }} />
    </div> : null}
    {!status.ready ? <button type="button" onClick={() => onSkip(copy.skip)} className="mx-auto block min-h-11 text-[13px] underline">{copy.skip}</button> : null}
  </div>;
}
