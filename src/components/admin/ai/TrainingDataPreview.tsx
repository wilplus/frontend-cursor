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
type Row = { component: Component; task?: string; source?: { snippet_id?: string; review_id?: string } } & Record<string, unknown>;
type Preview = {
  approval_version: number | null; split: string | null; fingerprint: string; rows: Row[]; missing: Component[];
  speaker_code?: string | null; whole_take_negative_count?: number;
};

function saveRows(rows: Row[]) {
  const text = rows.map((row) => JSON.stringify(row)).join("\n") + "\n";
  const url = URL.createObjectURL(new Blob([text], { type: "application/x-ndjson" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "take-training-data.jsonl";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      const current = await patternRequest<Preview>(founderChatPath + "/training", "POST", {
        action, take_id: reference.takeId, ...(reference.reviewId ? { review_id: reference.reviewId } : { scope: "take" }),
        fingerprint: preview?.fingerprint,
      });
      setPreview(current);
      if (action === "export") saveRows(current.rows);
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
  const identityMissing = preview.split === null || preview.speaker_code === null;
  return <>
    <p className="m-0 text-muted-foreground">
      {preview.approval_version !== null && <>{pl ? "Wersja" : "Version"} {preview.approval_version} · </>}
      {preview.rows.length} {pl ? "wiersze" : "rows"}
      {split && <> · {split}</>}
      {preview.speaker_code && <> · {preview.speaker_code}</>}
    </p>
    {preview.whole_take_negative_count ? <p className="m-0 text-muted-foreground">
      {preview.whole_take_negative_count} {pl ? "fragmenty bez zmian po sprawdzeniu całości" : "passages needing no change after the whole-Take review"}
    </p> : null}
    {preview.rows.map((row) => <details key={[row.component, row.source?.review_id, row.source?.snippet_id, row.task].join("/")}
      className="border-t border-border pt-2">
      <summary className="cursor-pointer font-medium">
        {labels[row.component]}{row.source?.snippet_id && (pl ? " · Bez zmian" : " · Nothing needed")}
        {row.task === "coaching_text" && (pl ? " · Tekst coachingu" : " · Coaching text")}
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
    <button type="button" className={choiceBubble(true)} onClick={download}
      disabled={locked || identityMissing || preview.rows.length === 0}>
      {pl ? "Pobierz JSONL" : "Download JSONL"}
    </button>
  </>;
}
