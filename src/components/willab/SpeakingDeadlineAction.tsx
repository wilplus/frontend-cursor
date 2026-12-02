"use client";

import { useState } from "react";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { isoDay } from "@/lib/willab/planCopy";
import { chatActionClass } from "./chats/chatAction";
import { chipLabel } from "./loungePrompts";
import { MonthGrid } from "./plan/MonthGrid";

function savedDeadline(setup: unknown) {
  if (!setup || typeof setup !== "object" || !("deadline" in setup)) return {};
  const raw = setup.deadline;
  return raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
}

export function SpeakingDeadlineAction({ onSave, disabled, setup }: {
  onSave: (value: string) => void;
  disabled?: boolean;
  setup?: unknown;
}) {
  const locale = useUiLocale();
  const today = new Date();
  const saved = savedDeadline(setup);
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState<Date | null>(() =>
    typeof saved.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(saved.day) && saved.day >= isoDay(today)
      ? new Date(`${saved.day}T12:00:00`) : null);
  const [month, setMonth] = useState(() => new Date((day ?? today).getFullYear(), (day ?? today).getMonth(), 1));
  const [time, setTime] = useState(() => typeof saved.time === "string" ? saved.time : "");
  const [zone, setZone] = useState(() =>
    typeof saved.zone === "string" ? saved.zone : Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  const copy = locale === "pl"
    ? { time: "Godzina (opcjonalnie)", zone: "Strefa czasowa", save: "Zapisz termin" }
    : { time: "Time (optional)", zone: "Time zone", save: "Save speaking date" };

  if (!open) return <button type="button" className={chatActionClass} disabled={disabled} onClick={() => setOpen(true)}>
    {chipLabel("pick_talk_deadline", locale)}
  </button>;

  return <form className="w-full max-w-xs space-y-3" onSubmit={(event) => {
    event.preventDefault();
    if (!day || (time && !zone.trim())) return;
    onSave(`${isoDay(day)}${time ? ` ${time} ${zone.trim()}` : ""}`);
    setOpen(false);
  }}>
    <MonthGrid locale={locale} month={month} enabled={(date) => isoDay(date) >= isoDay(today)} picked={day}
      onPick={setDay} onMonth={(step) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1))} />
    <label className="grid gap-1 text-sm">
      {copy.time}
      <input type="time" value={time} onChange={(event) => setTime(event.target.value)}
        className="rounded-lg border border-border bg-background px-2 py-1" />
    </label>
    {time ? <label className="grid gap-1 text-sm">
      {copy.zone}
      <input value={zone} onChange={(event) => setZone(event.target.value)} maxLength={70} required
        className="rounded-lg border border-border bg-background px-2 py-1" />
    </label> : null}
    <button type="submit" className={chatActionClass} disabled={disabled || !day}>{copy.save}</button>
  </form>;
}
