"use client";

/* -------------------------------------------------------------------------- */
/*  Data & consent (founder 2026-09-25, F2 = A).                              */
/*                                                                            */
/*  This page used to show the MLC-2 founder-canary consent, whose backend    */
/*  answers 410 because pooled learning is switched off, so every visitor     */
/*  saw "No MLC-2 founder-canary consent applies". It now shows the choices   */
/*  a person can actually change: the practice tick and the sensitive-        */
/*  information consent. The body lives in DataConsentChoices, because a      */
/*  Next.js page file may export only Next's own fields.                      */
/* -------------------------------------------------------------------------- */

import { useRef, useState } from "react";
import Link from "next/link";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DataConsentChoices from "@/components/account/DataConsentChoices";
import PolicyUpdateCard from "@/components/account/PolicyUpdateCard";
import TrainingConsentCard from "@/components/account/TrainingConsentCard";
import AiVoiceCard from "@/components/account/AiVoiceCard";
import PlanConsentCard from "@/components/account/PlanConsentCard";
import SpeakingMatchCard from "@/components/account/SpeakingMatchCard";
import WhatsAppCard from "@/components/account/WhatsAppCard";
import DumpScreenCard from "@/components/account/DumpScreenCard";
import SharedTakes from "@/components/account/SharedTakes";
import { ArchivedChatsCard } from "@/components/account/ProjectsCard";
import AccountSignInCard from "@/components/account/AccountSignInCard";
import DeleteAccountCard from "@/components/account/DeleteAccountCard";
import SupportCard from "@/components/account/SupportCard";
import { DATA_CONSENT_COPY } from "@/lib/legal/dataConsentCopy";
import {
  rememberDataConsentLeave,
  useDataConsentReturn,
} from "@/components/legal/legalReturn";

export default function DataConsentPage() {
  const [trainingOffered, setTrainingOffered] = useState(false);
  // Bumped when the policy update is accepted: the choices belong to the
  // new receipt, so they are read again.
  const [receiptNonce, setReceiptNonce] = useState(0);
  // Back from Privacy / Terms opens this page where it was left; any other
  // arrival (the menu) starts at the top (D-CS-5).
  const pageRef = useRef<HTMLElement | null>(null);
  useDataConsentReturn(pageRef);
  return (
    <main ref={pageRef} className="min-h-[100dvh] bg-background text-foreground">
      <DashboardHeader />
      <div className="mx-auto max-w-2xl px-6 py-12">
        <h1 className="text-3xl font-semibold tracking-tight">
          {DATA_CONSENT_COPY.title}
        </h1>
        <PolicyUpdateCard onAccepted={() => setReceiptNonce((n) => n + 1)} />
        <DataConsentChoices
          key={receiptNonce}
          intro={trainingOffered ? DATA_CONSENT_COPY.introWithTraining : DATA_CONSENT_COPY.intro}
        />
        <div className="mt-6">
          <TrainingConsentCard onOffered={setTrainingOffered} />
        </div>
        <AiVoiceCard />
        <PlanConsentCard />
        {/* Matching by how you speak, the signed card (backend N465, N559 item 6). */}
        <SpeakingMatchCard />
        <WhatsAppCard />
        {/* The dump screen's one switch (backend N507 item 2). */}
        <DumpScreenCard />
        <SharedTakes quietHover="hover:bg-muted hover:text-foreground" />
        <ArchivedChatsCard />
        <AccountSignInCard />
        <SupportCard />
        <DeleteAccountCard />
        <p className="mt-8 text-sm text-muted-foreground">
          <Link
            href="/privacy?from=data-consent"
            className="underline underline-offset-4"
            onClick={() => rememberDataConsentLeave(pageRef.current, "/privacy")}
          >
            Privacy Policy
          </Link>
          {" · "}
          <Link
            href="/terms?from=data-consent"
            className="underline underline-offset-4"
            onClick={() => rememberDataConsentLeave(pageRef.current, "/terms")}
          >
            Terms of Service
          </Link>
        </p>
      </div>
    </main>
  );
}
