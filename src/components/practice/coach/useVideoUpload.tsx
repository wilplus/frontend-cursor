"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { sendVideo } from "@/services/api/practice";
import { needsAgreement, useAgreement } from "../useAgreement";
import { COACH } from "../words";

/** Send a coach's video for one thing to fix, with how far it is. While it
 *  sends, the browser asks before the page closes. */
export function useVideoUpload(): {
  percent: number | null;
  note: string | null;
  screen: ReactNode;
  /** True when the consent screen opened: a first video waits for it. */
  asks: () => boolean;
  send: (fixId: string, file: File) => Promise<boolean>;
} {
  const agreement = useAgreement();
  const [percent, setPercent] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (percent === null) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [percent]);

  function refused(code: string): string {
    if (needsAgreement(code)) agreement.askAgain();
    return code === "TOO_LONG" ? COACH.tooLong : COACH.notSent;
  }

  async function send(fixId: string, file: File): Promise<boolean> {
    if (busy.current) return false;
    busy.current = true;
    setNote(null);
    setPercent(0);
    const sent = await sendVideo(fixId, file, (share) => setPercent(Math.round(share * 100)));
    busy.current = false;
    setPercent(null);
    if (!sent.ok) setNote(refused(sent.code));
    return sent.ok;
  }

  return { percent, note, screen: agreement.screen, asks: agreement.asks, send };
}
