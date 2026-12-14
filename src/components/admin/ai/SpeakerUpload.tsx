"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { AiPageClient, Speaker, SpeakerChoice } from "./aiPage";

type Props = {
  file: File;
  busy: boolean;
  list: AiPageClient["speakers"];
  cancel: () => void;
  confirm: (speaker: SpeakerChoice, requestId: string) => void;
};

export function SpeakerUpload({ file, busy, list, cancel, confirm }: Props) {
  const [mode, setMode] = useState<"new" | "existing" | null>(null);
  const [people, setPeople] = useState<Speaker[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [requestId] = useState(() => crypto.randomUUID());
  useEffect(() => {
    let active = true;
    list().then(rows => { if (active) setPeople(rows); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [list]);
  const picked = people?.find(person => person.id === id);
  const choice = mode === "new" && name.trim() ? { name: name.trim() }
    : mode === "existing" && picked ? { id: picked.id } : null;
  const option = "flex-1 rounded-full border px-3 py-2 aria-pressed:border-orange-600 aria-pressed:bg-orange-50";
  const field = "w-full rounded-xl border bg-white px-3 py-3";
  return (
    <fieldset disabled={busy} className="w-full space-y-4 rounded-2xl border p-5">
      <h2 className="text-xl font-semibold">Who is speaking?</h2>
      <p className="break-all text-sm text-neutral-600">{file.name}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={option} aria-pressed={mode === "new"}
          onClick={() => setMode("new")}>New speaker</button>
        <button type="button" className={option} aria-pressed={mode === "existing"}
          onClick={() => setMode("existing")}>Existing speaker</button>
      </div>
      {mode === "new" && <input aria-label="Name or alias" placeholder="Name or alias"
        className={field} maxLength={80} value={name} onChange={event => setName(event.target.value)} />}
      {mode === "existing" && (failed ? <p role="alert">Couldn’t load speakers. Try again.</p>
        : !people ? <Loader2 className="size-5 animate-spin" aria-label="Loading speakers" />
        : !people.length ? <p>No speakers yet.</p>
        : <select className={field} aria-label="Existing speaker" value={id} onChange={event => setId(event.target.value)}>
            <option value="" disabled>Choose a speaker</option>
            {people.map(person => <option key={person.id} value={person.id}>
              {person.name} · {person.id.slice(0, 8)}
            </option>)}
          </select>)}
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="py-2" onClick={cancel}>Cancel</button>
        <button type="button" className="rounded-full bg-neutral-900 px-6 py-3 font-medium text-white disabled:opacity-40"
          disabled={!choice || busy} aria-busy={busy || undefined}
          onClick={() => { if (choice) confirm(choice, requestId); }}>Upload</button>
      </div>
    </fieldset>
  );
}
