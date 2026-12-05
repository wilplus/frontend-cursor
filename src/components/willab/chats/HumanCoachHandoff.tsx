"use client";

import { chatActionClass } from "./chatAction";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, AudioLines, FileText, LockKeyhole, Mail, MessagesSquare } from "lucide-react";
import {
  HumanCoachError, readCoachReviewPreview, sendCoachReview,
  type HumanCoachOffer, type ReviewPreview,
} from "@/services/api/humanCoach";

export const COACH_REVIEW_CHANGED = "willab:coach-review-changed";

const FIELD = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-base text-foreground";
const SUBTLE = "text-[13px] text-muted-foreground";

export default function HumanCoachHandoff({ offer, insideProject }: { offer: HumanCoachOffer; insideProject: boolean }) {
  const [opened, setOpened] = useState(false);
  const [sent, setSent] = useState(false);
  const close = () => setOpened(false);
  const canSend = offer.send && offer.project_id && offer.take_session_id;

  return <div className="mt-3 whitespace-normal">
    <div className="flex flex-wrap gap-2">
      {canSend && <button type="button" className={chatActionClass} onClick={() => setOpened(true)} disabled={sent}>
        <Mail className="size-4" aria-hidden />Send Take to Artur
      </button>}
    </div>
    {sent && !insideProject ? <p className={"mt-2 " + SUBTLE} role="status">Take sent to Artur. His feedback will come back to the project chat.</p> : null}
    {opened && offer.project_id && offer.take_session_id && <HandoffDialog title="Send Take to Artur" onClose={close}>
      <ReviewSheet project={offer.project_id} take={offer.take_session_id} onSent={() => {
        setSent(true);
        window.dispatchEvent(new CustomEvent(COACH_REVIEW_CHANGED, { detail: offer.project_id }));
        close();
      }} />
    </HandoffDialog>}
  </div>;
}

function HandoffDialog({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog?.showModal) dialog.showModal();
    else dialog?.setAttribute("open", "");
  }, []);
  return <dialog ref={ref} aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-border bg-background p-5 text-foreground shadow-xl backdrop:bg-black/30 sm:p-7">
    <button type="button" onClick={onClose} className="mb-3 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden />Back to chat
    </button>
    <div className="mb-5 flex items-center gap-3">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary">A</span>
      <div>
        <h2 id={titleId} className="text-[21px] font-semibold leading-tight tracking-tight">{title}</h2>
      </div>
    </div>
    {children}
  </dialog>;
}

function message(error: unknown): string {
  return error instanceof HumanCoachError ? error.message : "Please try again.";
}

function useHandoffData<T>(load: () => Promise<T>) {
  const [value, setValue] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    void load().then((result) => { if (active) setValue(result); }, (err) => { if (active) setError(message(err)); });
    return () => { active = false; };
  }, [load, revision]);
  return { value, error, retry: () => { setValue(null); setError(""); setRevision((n) => n + 1); } };
}

function Loading({ error, retry }: { error: string; retry: () => void }) {
  return error ? <div role="alert" className="space-y-2">
    <p>{error}</p><button type="button" className={chatActionClass} onClick={retry}>Try again</button>
  </div> : <p className={SUBTLE} role="status">Loading…</p>;
}

function ReviewSheet({ project, take, onSent }: { project: string; take: string; onSent: () => void }) {
  const load = useMemo(() => () => readCoachReviewPreview(project, take), [project, take]);
  const { value, error, retry } = useHandoffData(load);
  if (!value) return <Loading error={error} retry={retry} />;
  if (value.sent) return <p role="status">This Take was sent to Artur.</p>;
  return <ReviewForm review={value} project={project} take={take} onSent={onSent} />;
}

function ReviewForm({ review, project, take, onSent }: {
  review: ReviewPreview; project: string; take: string; onSent: () => void;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const seconds = Math.round(Math.max(review.duration_seconds ?? 0, 0));
  const duration = seconds ? [Math.floor(seconds / 60) + " min", seconds % 60 + " sec"].join(" ") : "";

  async function send() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await sendCoachReview(project, take, note);
      onSent();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void send(); }}>
    <p className={SUBTLE}>{[review.project_title, review.take_index && "Take " + review.take_index].filter(Boolean).join(" · ")}</p>
    <ul className="divide-y divide-border border-y border-border text-sm">
      <ReviewItem icon={<AudioLines className="size-4" aria-hidden />} title="Full recording" description={duration} />
      <ReviewItem icon={<FileText className="size-4" aria-hidden />} title="Ideal Text" description="Slides and their text" />
      <ReviewItem icon={<MessagesSquare className="size-4" aria-hidden />} title="Feedback walk" description="The full exchange and saved practice" />
    </ul>
    <label className="block text-sm">
      <span className="mb-1.5 flex flex-wrap justify-between gap-1 font-medium">
        <span>Message to Artur <span className={"font-normal " + SUBTLE}>· Optional</span></span>
        <span aria-hidden className={SUBTLE}>{note.length} / 300</span>
      </span>
      <textarea className={FIELD} rows={2} maxLength={300} value={note} disabled={busy}
        placeholder="What would you like Artur to focus on?" onChange={(event) => setNote(event.target.value)} />
    </label>
    {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <p className={"flex max-w-xs items-start gap-2 " + SUBTLE}>
        <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden />
        Artur receives your note and a private link by email. For his review only.
      </p>
      <button type="submit" className={`${chatActionClass} shrink-0`} disabled={busy}>{busy ? "Sending…" : "Send Take"}</button>
    </div>
  </form>;
}

function ReviewItem({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return <li className="flex items-start gap-2.5 py-2.5">
    <span className="mt-0.5 text-primary">{icon}</span>
    <div><strong className="font-medium">{title}</strong>{description && <p className={SUBTLE}>{description}</p>}</div>
  </li>;
}
