"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";

export interface ConfirmCopy {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  failedLabel?: string;
}

export function ConfirmDelete({
  copy,
  onCancel,
  onDelete,
  onFailure,
}: {
  copy: ConfirmCopy;
  onCancel: () => void;
  onDelete: () => Promise<boolean>;
  onFailure?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  async function confirm() {
    setBusy(true);
    setFailed(false);
    const ok = await onDelete().catch(() => false);
    if (!ok) {
      setBusy(false);
      if (onFailure) {
        onFailure();
        return;
      }
      setFailed(true);
    }
  }

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/35 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-project-title"
    >
      <div className="w-full max-w-sm rounded-3xl bg-background p-5 shadow-xl">
        <h2
          id="delete-project-title"
          className="break-words text-[18px] font-semibold text-foreground"
        >
          {copy.title}
        </h2>
        <p className="mt-2 text-[14px] text-muted-foreground">
          {copy.body}
        </p>
        {failed ? (
          <p className="mt-2 text-[13px] text-record">
            {copy.failedLabel ?? "Couldn't delete. Try again."}
          </p>
        ) : null}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={busy}
            className="rounded-full"
          >
            {copy.cancelLabel ?? "Cancel"}
          </Button>
          <Button
            type="button"
            onClick={() => void confirm()}
            disabled={busy}
            className="rounded-full bg-record text-record-foreground hover:bg-record/90"
          >
            {copy.confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
