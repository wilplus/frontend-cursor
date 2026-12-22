"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Phase1AcceptanceFlow from "@/components/willab/Phase1AcceptanceFlow";
import { fetchAuthorization, type AuthorizationStatus } from "@/services/api/processingAuthorization";

/* -------------------------------------------------------------------------- */
/*  Nobody records before they agree to it. A new person meets the app's own   */
/*  consent screen, unchanged, the first time they start to record; everyone   */
/*  who agreed before never sees it. The server refuses a recording without    */
/*  the agreement whatever happens here.                                       */
/* -------------------------------------------------------------------------- */

export function useAgreement(): { asks: () => boolean; askAgain: () => void; screen: ReactNode } {
  const [status, setStatus] = useState<AuthorizationStatus | null>(null);
  const [open, setOpen] = useState(false);
  const [reads, setReads] = useState(0);

  useEffect(() => {
    let active = true;
    void fetchAuthorization().then((read) => { if (active) setStatus(read); });
    return () => { active = false; };
  }, [reads]);

  const required = status?.kind === "acceptance_required" ? status : null;
  /** True when the consent screen opened instead of the microphone. */
  const asks = useCallback(() => {
    if (required) setOpen(true);
    return required !== null;
  }, [required]);
  const askAgain = useCallback(() => {
    setOpen(true);
    setReads((n) => n + 1);
  }, []);
  const accepted = useCallback(() => {
    setOpen(false);
    setStatus(null);
    setReads((n) => n + 1);
  }, []);

  const screen = open && required ? (
    <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-background pt-[env(safe-area-inset-top)]">
      <div className="flex min-h-full flex-col">
        <Phase1AcceptanceFlow
          key={`${required.policy.policyVersion}:${reads}`}
          policy={required.policy}
          priorCountry={required.priorCountry}
          onAccepted={accepted}
          onStale={() => setReads((n) => n + 1)}
        />
      </div>
    </div>
  ) : null;
  return { asks, askAgain, screen };
}

/** The server's refusals that the consent screen answers. */
export function needsAgreement(code: string): boolean {
  return code.startsWith("PROCESSING_") && code !== "PROCESSING_SERVICE_BLOCKED";
}
