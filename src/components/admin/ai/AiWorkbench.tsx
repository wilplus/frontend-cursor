"use client";

import { useState } from "react";
import Link from "next/link";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import MomentDesk from "@/components/willab/chats/training/MomentDesk";
import { RealTakeQueue, RealTakeReview, type ReviewedRealTake } from "@/components/willab/chats/training/RealTakeDesk";
import TrainingPanel from "@/components/willab/chats/training/TrainingPanel";
import { cn } from "@/lib/utils";
import AiEvals from "./AiEvals";
import FounderChat, { AuditLibraryExample, AuditLibraryRow, useFounderChat } from "./FounderChat";

const TABS = [
  ["waiting", "Waiting Room", "Poczekalnia"],
  ["library", "Library", "Biblioteka"],
  ["experiments", "Experiments", "Eksperymenty"],
  ["evals", "Evals", "Ewaluacje"],
  ["chat", "Chat", "Chat"],
] as const;
type Tab = (typeof TABS)[number][0];
export type AiView = { tab: Tab; reference?: ReviewedRealTake; audit?: boolean };

function saveAiView(next: AiView) {
  const url = new URL(window.location.href);
  for (const key of ["tab", "take", "review", "audit"]) url.searchParams.delete(key);
  if (next.tab !== "waiting" || next.reference) url.searchParams.set("tab", next.tab);
  if (next.reference) {
    url.searchParams.set("take", next.reference.takeId);
    url.searchParams.set("review", next.reference.reviewId);
  }
  if (next.audit) url.searchParams.set("audit", "katie");
  window.history.replaceState(window.history.state, "", url);
}

export default function AiWorkbench({ initialView = { tab: "waiting" } }: { initialView?: AiView }) {
  const locale = useUiLocale();
  const polish = locale === "pl";
  const [view, setView] = useState<AiView>(initialView);
  const { tab, reference } = view;
  const [chatReference, setChatReference] = useState(initialView.reference);
  const [experiment, setExperiment] = useState<"takes" | "recorded" | null>(null);
  const recordedExamples = tab === "experiments" && experiment === "recorded";
  const libraryIndex = tab === "library" && !reference && !view.audit;
  const { chat: audit } = useFounderChat(undefined, libraryIndex);

  function navigate(next: AiView) {
    setView(next);
    saveAiView(next);
  }

  const setTab = (next: Tab) => navigate({ tab: next, reference: next === "chat" ? chatReference : undefined });
  const openChat = (selected: ReviewedRealTake) => { setChatReference(selected); navigate({ tab: "chat", reference: selected }); };
  const openApproved = (selected: ReviewedRealTake) => navigate({ tab: "library", reference: selected });
  const openAudit = () => navigate({ tab: "library", audit: true });
  const openRecordedExamples = () => { setTab("experiments"); setExperiment("recorded"); };
  const navigation = (
    <nav aria-label="AI" className="flex flex-wrap gap-x-5 border-b border-border">
      {TABS.map(([id, en, pl]) => <button key={id} type="button" aria-pressed={tab === id}
        onClick={() => { setTab(id); if (id === "experiments") setExperiment(null); }} className={cn("min-h-11 border-b-2 px-0.5 text-sm font-medium",
          tab === id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
        {polish ? pl : en}
      </button>)}
    </nav>
  );
  return <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-6 sm:px-7">
    <h1 className="m-0 text-2xl font-semibold">AI</h1>
    {tab === "waiting" ? <RealTakeQueue key={reference?.reviewId ?? "waiting"} locale={locale} navigation={navigation}
      initialReference={reference} onChat={openChat} onApproved={openApproved} /> : tab === "chat" ? <>
      {navigation}
      <FounderChat key={reference?.reviewId ?? "audit"} pl={polish} reference={reference}
        onReview={() => navigate({ tab: "waiting", reference })} onAuditApproved={openAudit} />
    </> : tab === "library" && (view.audit || reference) ? <>
      {navigation}
      {reference ? <RealTakeReview key={reference.reviewId} reference={reference} locale={locale}
        onChat={openChat} onBack={() => setTab("library")} /> : <AuditLibraryExample pl={polish} onBack={() => setTab("library")} />}
    </> : tab === "library" || recordedExamples ? (
      <MomentDesk key="moments" room={tab === "library" ? "library" : "waiting"} showRealTakes={!recordedExamples}
        onChat={openChat} onApproved={openApproved}
        libraryExtra={libraryIndex && audit?.approval ? <AuditLibraryRow chat={audit} pl={polish} onOpen={openAudit} /> : undefined}
        navigation={recordedExamples ? <>{navigation}<h2 className="m-0 font-semibold">
          {polish ? "Nagrane przykłady" : "Recorded examples"}
        </h2></> : navigation} onWaiting={openRecordedExamples} />
    ) : tab === "experiments" ? (
      experiment === "takes" ? <TrainingPanel navigation={<>{navigation}<button type="button"
        className="min-h-11 self-start text-sm underline underline-offset-4"
        onClick={() => setExperiment(null)}>{polish ? "Eksperymenty" : "Experiments"}</button></>} />
        : <>{navigation}<ExperimentOptions polish={polish} onTakes={() => setExperiment("takes")}
          onRecorded={openRecordedExamples} onEvals={() => setTab("evals")} /></>
    ) : <>{navigation}<AiEvals polish={polish} /></>}
  </main>;
}

function ExperimentOptions({ polish, onTakes, onRecorded, onEvals }: {
  polish: boolean; onTakes: () => void; onRecorded: () => void; onEvals: () => void;
}) {
  return <div className="flex flex-col divide-y divide-border border-y border-border">
    <ExperimentButton onClick={onTakes} title={polish ? "Nagrania z aplikacji" : "App Takes"}
      description={polish ? "Przeglądaj wzorce i interwencje." : "Review patterns and interventions."} />
    <ExperimentButton onClick={onRecorded} title={polish ? "Nagrane przykłady" : "Recorded examples"}
      description={polish ? "Nagraj, zaimportuj i sprawdź przykłady." : "Record, import and review example clips."} />
    <ExperimentButton onClick={onEvals} title={polish ? "Kalibracja Pickera" : "Picker calibration"}
      description={polish ? "Porównaj decyzje obu Pickerów z oceną recenzenta." : "Check both pickers against reviewer judgments."} />
    <Link href="/admin/users" className="flex min-h-11 flex-col gap-0.5 py-3 hover:underline">
      <span className="font-medium">{polish ? "Punkty odniesienia głosu" : "Voice baselines"}</span>
      <span className="text-sm text-muted-foreground">{polish ? "Wybierz osobę i przejdź do nagrań." : "Find a speaker’s baseline in their Takes."}</span>
    </Link>
  </div>;
}

function ExperimentButton({ onClick, title, description }: { onClick: () => void; title: string; description: string }) {
  return <button type="button" onClick={onClick} className="flex min-h-11 flex-col gap-0.5 py-3 text-left hover:underline">
    <span className="font-medium">{title}</span>
    <span className="text-sm text-muted-foreground">{description}</span>
  </button>;
}
