"use client";

import { useState } from "react";
import type { OpenRealTake } from "@/components/willab/chats/training/RealTakeDesk";
import { patternRequest } from "@/components/willab/chats/training/speakingPatterns";
import { choiceBubble } from "@/components/willab/chats/training/ui";
import { founderChatPath } from "./FounderWork";

const labels = {
  moment_picker: "Moment Picker",
  intervention_picker: "Intervention Picker",
  mistral_coaching_writer: "Mistral",
};
type Component = keyof typeof labels;
type Row = { component: Component; task?: string; source?: { review_id?: string }; target?: { decision?: string } } & Record<string, unknown>;
type Preview = {
  approval_version: number | null; split: string | null; fingerprint: string; rows: Row[]; missing: Component[];
  speaker_code?: string | null; whole_take_negative_count?: number;
  manifest?: { coverage: "partial" | "complete"; purpose: "coach_pilot" } & Record<string, unknown>;
};
type Download = { jsonl: string; filename: string };

function saveDownload({ jsonl, filename }: Download) {
  const blobUrls = URL;
  const url = blobUrls.createObjectURL(new Blob([jsonl], { type: "application/x-ndjson" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => blobUrls.revokeObjectURL(url), 1000);
}

export default function TrainingDataPreview({ pl, reference, disabled }: {
  pl: boolean; reference: OpenRealTake; disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Preview>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const heading = pl ? "Podgląd danych treningowych" : "Preview training data";
  async function submit(action: "preview" | "export") {
    setBusy(true); setError("");
    if (action === "preview") setPreview(undefined);
    try {
      const current = await patternRequest<Preview | Download>(founderChatPath + "/training", "POST", {
        action, take_id: reference.takeId, ...(reference.reviewId ? { review_id: reference.reviewId } : { scope: "take" }),
        fingerprint: preview?.fingerprint, format: "pilot-jsonl-v1", frontend_build: process.env.NEXT_PUBLIC_BUILD_ID,
      });
      if (action === "preview" && "manifest" in current) setPreview(current);
      else if (action === "export" && "jsonl" in current && current.jsonl && current.filename) saveDownload(current);
      else throw new Error(pl ? "Odśwież stronę, aby pobrać dane pilotażowe." : "Refresh the workbench to download pilot data.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message
        : (pl ? "Nie udało się odczytać danych treningowych." : "Couldn’t read the training data."));
    } finally { setBusy(false); }
  }

  return <section className="space-y-2" aria-label={heading}>
    <button type="button" className={choiceBubble(false)} disabled={disabled || busy} aria-expanded={open} onClick={() => {
      setOpen(!open);
      if (!open) void submit("preview");
    }}>{heading}</button>
    {open && <div className="space-y-2 rounded-xl border border-border p-3 text-sm">
      {busy && <p role="status" className="m-0">{pl ? "Wczytywanie…" : "Loading…"}</p>}
      {error && <p role="alert" className="m-0 text-destructive">{error}</p>}
      {preview && <TrainingRows pl={pl} preview={preview} locked={busy || disabled || !!error}
        download={() => void submit("export")} />}
      {error && <button type="button" className={choiceBubble(false)} disabled={busy || disabled}
        onClick={() => void submit("preview")}>{pl ? "Odśwież podgląd" : "Refresh preview"}</button>}
    </div>}
  </section>;
}


function TrainingRows({ pl, preview, locked, download }: {
  pl: boolean; preview: Preview; locked: boolean; download: () => void;
}) {
  const splits: Record<string, string> = pl
    ? { train: "trening", validation: "walidacja", test: "test" }
    : { train: "training", validation: "validation", test: "test" };
  const split = preview.split ? splits[preview.split] : undefined;
  const identityMissing = !split || !preview.speaker_code;
  const pilot = preview.manifest?.purpose === "coach_pilot";
  const partial = preview.manifest?.coverage === "partial";
  return <>
    {pilot && <p className="m-0 font-medium">
      {pl ? "Dane pilotażowe" : "Pilot data"}{partial && (pl ? " · Częściowy eksport" : " · Partial export")}
    </p>}
    <p className="m-0 text-muted-foreground">
      {preview.approval_version !== null && <>{pl ? "Wersja" : "Version"} {preview.approval_version} · </>}
      {preview.rows.length} {pl ? "wiersze" : "rows"}
      {split && <> · {split}</>}
      {preview.speaker_code && <> · {preview.speaker_code}</>}
    </p>
    {preview.whole_take_negative_count ? <p className="m-0 text-muted-foreground">
      {preview.whole_take_negative_count} {pl ? "fragmenty bez zmian po sprawdzeniu całości" : "passages needing no change after the whole-Take review"}
    </p> : null}
    {preview.rows.map((row) => <details key={[row.component, row.source?.review_id, row.task].join("/")}
      className="border-t border-border pt-2">
      <summary className="cursor-pointer font-medium">
        {labels[row.component]}{row.target?.decision === "leave_alone" && (pl ? " · Bez zmian" : " · Nothing needed")}
        {row.task === "coaching_text" && (pl ? " · Tekst coachingu" : " · Coaching text")}
        {row.task === "rephrasing" && (pl ? " · Przeformułowanie" : " · Rephrasing")}
      </summary>
      <pre className="mb-0 mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-3 text-xs">
        {JSON.stringify(row, null, 2)}
      </pre>
    </details>)}
    {preview.missing.length > 0 && <p className="m-0 text-muted-foreground">
      {pl ? "Brak zatwierdzonych danych" : "Waiting for a usable judgment"} · {preview.missing.map((name) => labels[name]).join(", ")}
    </p>}
    {identityMissing && <p className="m-0 text-muted-foreground">
      {pl ? "Eksport wymaga przypisania mówcy do zbioru." : "Export needs a dataset split for this speaker."}
    </p>}
    {pilot && <details className="border-t border-border pt-2">
      <summary className="cursor-pointer font-medium">{pl ? "Metryka eksportu" : "Export manifest"}</summary>
      <pre className="mb-0 mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words bg-muted p-3 text-xs">
        {JSON.stringify(preview.manifest, null, 2)}
      </pre>
    </details>}
    <button type="button" className={choiceBubble(true)} onClick={download}
      disabled={locked || !pilot || identityMissing || preview.rows.length === 0}>
      {pl ? "Pobierz JSONL" : "Download JSONL"}
    </button>
  </>;
}
