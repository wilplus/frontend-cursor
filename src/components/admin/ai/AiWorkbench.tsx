"use client";

import { useState } from "react";
import Link from "next/link";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import MomentDesk from "@/components/willab/chats/training/MomentDesk";
import { RealTakeQueue } from "@/components/willab/chats/training/RealTakeDesk";
import TrainingPanel from "@/components/willab/chats/training/TrainingPanel";
import { cn } from "@/lib/utils";
import AiEvals from "./AiEvals";

const TABS = [
  ["waiting", "Waiting Room", "Poczekalnia"],
  ["library", "Library", "Biblioteka"],
  ["experiments", "Experiments", "Eksperymenty"],
  ["evals", "Evals", "Ewaluacje"],
] as const;
type Tab = (typeof TABS)[number][0];

export default function AiWorkbench() {
  const locale = useUiLocale();
  const polish = locale === "pl";
  const [tab, setTab] = useState<Tab>("waiting");
  const [experiment, setExperiment] = useState<"takes" | "recorded" | null>(null);
  const recordedExamples = tab === "experiments" && experiment === "recorded";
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
    {tab === "waiting" ? <RealTakeQueue locale={locale} navigation={navigation} /> : tab === "library" || recordedExamples ? (
      <MomentDesk key="moments" room={tab === "library" ? "library" : "waiting"} showRealTakes={!recordedExamples}
        navigation={recordedExamples ? <>{navigation}<h2 className="m-0 font-semibold">
          {polish ? "Nagrane przykłady" : "Recorded examples"}
        </h2></> : navigation} onWaiting={openRecordedExamples} />
    ) : tab === "experiments" ? (
      experiment === "takes" ? <TrainingPanel navigation={<>{navigation}<button type="button"
        className="min-h-11 self-start text-sm underline underline-offset-4"
        onClick={() => setExperiment(null)}>{polish ? "Eksperymenty" : "Experiments"}</button></>} />
        : <>{navigation}
          <div className="flex flex-col divide-y divide-border border-y border-border">
            <ExperimentButton onClick={() => setExperiment("takes")} title={polish ? "Nagrania z aplikacji" : "App Takes"}
              description={polish ? "Przeglądaj wzorce i interwencje." : "Review patterns and interventions."} />
            <ExperimentButton onClick={openRecordedExamples} title={polish ? "Nagrane przykłady" : "Recorded examples"}
              description={polish ? "Nagraj, zaimportuj i sprawdź przykłady." : "Record, import and review example clips."} />
            <ExperimentButton onClick={() => setTab("evals")}
              title={polish ? "Kalibracja Pickera" : "Picker calibration"}
              description={polish ? "Porównaj decyzje obu Pickerów z oceną recenzenta." : "Check both pickers against reviewer judgments."} />
            <Link href="/admin/users" className="flex min-h-11 flex-col gap-0.5 py-3 hover:underline">
              <span className="font-medium">{polish ? "Punkty odniesienia głosu" : "Voice baselines"}</span>
              <span className="text-sm text-muted-foreground">{polish ? "Wybierz osobę i przejdź do nagrań." : "Find a speaker’s baseline in their Takes."}</span>
            </Link>
          </div>
        </>
    ) : <>{navigation}<AiEvals polish={polish} /></>}
  </main>;
}

function ExperimentButton({ onClick, title, description }: { onClick: () => void; title: string; description: string }) {
  return <button type="button" onClick={onClick} className="flex min-h-11 flex-col gap-0.5 py-3 text-left hover:underline">
    <span className="font-medium">{title}</span>
    <span className="text-sm text-muted-foreground">{description}</span>
  </button>;
}
