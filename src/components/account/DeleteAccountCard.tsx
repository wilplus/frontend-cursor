"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/account/ConfirmDelete";
import {
  cancelAccountDeletion,
  requestAccountDeletion,
  type PendingDeletion,
} from "@/services/api/accountDeletion";
import {
  fetchAuthorization,
  pendingAccountDeletion,
} from "@/services/api/processingAuthorization";
import {
  ACCOUNT_DELETE_ENABLED,
  DELETE_ACCOUNT_COPY as COPY,
} from "@/lib/legal/deleteAccountCopy";
import {
  ACCOUNT_DELETION_CANCEL_ENABLED,
  LEAVING_COPY as LEAVING,
  deletionDate,
  withTrainingLine,
} from "@/lib/legal/leavingCopy";
import { fetchTrainingConsent } from "@/services/api/trainingConsent";

/** The settings prototype's .sbtn buttons hover grey, not the outline
 *  variant's orange, and keep their text colour; .sbtn.red stays red (D-CS-6). */
export const SBTN_HOVER = "hover:bg-muted hover:text-foreground";
export const SBTN_RED_HOVER = "hover:bg-muted hover:text-destructive";
/* -------------------------------------------------------------------------- */
/*  Delete my account, in Data & consent (founder 2026-10-05, Q3a).           */
/*                                                                            */
/*  One button, then the shared confirm; nothing is sent before "Delete my    */
/*  account" in the confirm. The backend records the request, stops new       */
/*  processing at once and deletes after a 7-day window (0422, N48.4 Q14 A).  */
/*  On since the founder signed the words (ACCOUNT_DELETE_ENABLED).           */
/*                                                                            */
/*  A deletion already under way is read from the status on arrival, so a     */
/*  reload says so instead of offering the button again. Cancelling inside    */
/*  the window and the window's words are signed and on (W2, W3, S1 A; N50;   */
/*  ACCOUNT_DELETION_CANCEL_ENABLED). For a person with an active training    */
/*  yes the confirm ends with the signed "A model already trained stays."     */
/*  (W5 A).                                                                   */
/* -------------------------------------------------------------------------- */

async function readPending(): Promise<PendingDeletion | null> {
  return pendingAccountDeletion(await fetchAuthorization());
}

/** An active training yes. Unknown reads as no: the confirm without W5's
 *  line, which is what everyone saw before training existed. */
async function readTrainingYes(): Promise<boolean> {
  return (await fetchTrainingConsent())?.active === true;
}

/** The line while a deletion is under way: the day it completes once the
 *  window's words are signed, the signed words otherwise. */
function pendingLine(pending: PendingDeletion | null, cancelEnabled: boolean): string {
  const date = cancelEnabled ? deletionDate(pending?.completesAfter ?? null) : null;
  return date ? LEAVING.accountDeletedOn(date) : COPY.done;
}

function CancelDeletion({ show, busy, onCancel }: { show: boolean; busy: boolean; onCancel: () => void }) {
  if (!show) return null;
  return (
    <Button variant="outline" className={`mt-3 ${SBTN_HOVER}`} disabled={busy} onClick={onCancel}>
      {LEAVING.cancel}
    </Button>
  );
}

function DeletionProblem({ problem }: { problem: string | null }) {
  if (!problem) return null;
  return <p className="mt-2 text-sm text-destructive" role="alert">{problem}</p>;
}

function CancelledNote({ show }: { show: boolean }) {
  if (!show) return null;
  return <p className="mt-2 text-sm text-foreground" role="status">{LEAVING.cancelled}</p>;
}

function cancelProblem(kind: string) {
  return kind === "refused" ? LEAVING.cancelTooLate : LEAVING.cancelFailed;
}

function deletionCardOptions(options: {
  enabled?: boolean;
  cancelEnabled?: boolean;
  loadPending?: () => Promise<PendingDeletion | null>;
  loadTrainingYes?: () => Promise<boolean>;
}) {
  return {
    enabled: options.enabled ?? ACCOUNT_DELETE_ENABLED,
    cancelEnabled: options.cancelEnabled ?? ACCOUNT_DELETION_CANCEL_ENABLED,
    loadPending: options.loadPending ?? readPending,
    loadTrainingYes: options.loadTrainingYes ?? readTrainingYes,
  };
}

export default function DeleteAccountCard({
  enabled,
  cancelEnabled,
  loadPending,
  loadTrainingYes,
}: {
  enabled?: boolean;
  cancelEnabled?: boolean;
  /** The account deletion already under way, if any. */
  loadPending?: () => Promise<PendingDeletion | null>;
  /** Whether this person's training switch is on (W5 A). */
  loadTrainingYes?: () => Promise<boolean>;
}) {
  ({ enabled, cancelEnabled, loadPending, loadTrainingYes } = deletionCardOptions({
    enabled, cancelEnabled, loadPending, loadTrainingYes,
  }));
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState<PendingDeletion | null>(null);
  const [cancelled, setCancelled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [tooLate, setTooLate] = useState(false);
  const [trainingYes, setTrainingYes] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void loadPending()
      .catch(() => null)
      .then((found) => {
        if (alive && found) setPending(found);
      });
    void loadTrainingYes()
      .catch(() => false)
      .then((yes) => {
        if (alive) setTrainingYes(yes === true);
      });
    return () => {
      alive = false;
    };
  }, [enabled, loadPending, loadTrainingYes]);

  if (!enabled) return null;

  const underWay = done || pending !== null;
  const canCancel = cancelEnabled && !!pending?.cancellable && !tooLate;

  async function cancel() {
    if (!pending) return;
    setBusy(true);
    setProblem(null);
    const result = await cancelAccountDeletion(pending.purgeId);
    setBusy(false);
    if (result.kind === "cancelled") {
      setPending(null);
      setDone(false);
      setCancelled(true);
      return;
    }
    setTooLate(result.kind === "refused" || tooLate);
    setProblem(cancelProblem(result.kind));
  }

  return (
    <section className="mt-8 rounded-xl border border-border p-4" data-testid="delete-account-card">
      <h2 className="text-base font-semibold">{COPY.title}</h2>
      {underWay ? (
        <>
          <p className="mt-2 text-sm text-foreground" role="status">
            {pendingLine(pending, cancelEnabled)}
          </p>
          <CancelDeletion show={canCancel} busy={busy} onCancel={() => void cancel()} />
          <DeletionProblem problem={problem} />
        </>
      ) : (
        <>
          <CancelledNote show={cancelled} />
          <p className="mt-2 text-sm text-muted-foreground">{COPY.body}</p>
          <Button variant="outline" className={`mt-3 text-destructive ${SBTN_RED_HOVER}`} onClick={() => setConfirming(true)}>
            {COPY.button}
          </Button>
        </>
      )}
      {confirming ? (
        <ConfirmDelete
          copy={{
            title: COPY.confirmTitle,
            body: withTrainingLine(
              cancelEnabled ? LEAVING.accountConfirmBody : COPY.confirmBody,
              trainingYes,
            ),
            confirmLabel: COPY.confirmLabel,
          }}
          onCancel={() => setConfirming(false)}
          onDelete={async () => {
            const result = await requestAccountDeletion();
            if (result.ok) {
              setConfirming(false);
              setCancelled(false);
              setTooLate(false);
              setProblem(null);
              setPending(result.pending);
              setDone(true);
            }
            return result.ok;
          }}
        />
      ) : null}
    </section>
  );
}
