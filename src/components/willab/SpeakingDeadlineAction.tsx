"use client";

import IPhoneInlineButton from "@/components/willab/chats/IPhoneInlineButton";
import { useState } from "react";
import { useIPhoneChat } from "@/lib/phone/chatSurface";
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

function deadlineHint(setup: unknown) {
  if (!setup || typeof setup !== "object" || !("deadline_hint" in setup)) return {};
  const raw = setup.deadline_hint;
  return raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
}

function suggestedDay(hint: Record<string, unknown>, today: Date): Date | null {
  if (typeof hint.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(hint.day) && hint.day >= isoDay(today)) {
    const date = new Date(`${hint.day}T12:00:00`);
    if (Number.isFinite(date.getTime()) && isoDay(date) === hint.day) return date;
  }
  const offset = typeof hint.days_from_today === "number" && (hint.days_from_today === 0 || hint.days_from_today === 1)
    ? hint.days_from_today
    : typeof hint.weekday === "number" && Number.isInteger(hint.weekday) && hint.weekday >= 0 && hint.weekday <= 6
      ? (hint.weekday + 1 - today.getDay() + 7) % 7 + (hint.next_week ? 7 : 0) : null;
  return offset === null ? null : new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12);
}

export function SpeakingDeadlineAction({ onSave, disabled, setup }: {
  onSave: (value: string) => void;
  disabled?: boolean;
  setup?: unknown;
}) {
  const locale = useUiLocale();
  const iphone = useIPhoneChat();
  const today = new Date();
  const saved = savedDeadline(setup);
  const hint = deadlineHint(setup);
  const proposedDay = suggestedDay(hint, today);
  const [open, setOpen] = useState(Boolean(setup && typeof setup === "object" && "open_deadline" in setup && setup.open_deadline));
  const [day, setDay] = useState<Date | null>(() =>
    proposedDay ?? (typeof saved.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(saved.day) && saved.day >= isoDay(today)
      ? new Date(`${saved.day}T12:00:00`) : null));
  const [month, setMonth] = useState(() => new Date((day ?? today).getFullYear(), (day ?? today).getMonth(), 1));
  const [time, setTime] = useState(() => typeof hint.time === "string" ? hint.time
    : !proposedDay && typeof saved.time === "string" ? saved.time : "");
  const [zone, setZone] = useState(() =>
    typeof saved.zone === "string" ? saved.zone : Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  const copy = locale === "pl"
    ? { time: "Godzina (opcjonalnie)", zone: "Strefa czasowa", save: "Zapisz termin", later: "Ustaw termin później" }
    : { time: "Time (optional)", zone: "Time zone", save: "Save speaking date", later: "Set the date later" };

  if (!open) return <IPhoneInlineButton appearance="tinted" symbol="calendar" type="button" className={chatActionClass} disabled={disabled} onClick={() => setOpen(true)}>
    {chipLabel("pick_talk_deadline", locale)}
  </IPhoneInlineButton>;

  return <form className="w-full max-w-xs space-y-3" onSubmit={(event) => {
    event.preventDefault();
    if (!day || (time && !zone.trim())) return;
    onSave(`${isoDay(day)}${time ? ` ${time} ${zone.trim()}` : ""}`);
    setOpen(false);
  }}>
    {iphone ? <input type="date" aria-label={chipLabel("pick_talk_deadline", locale)}
      className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-base"
      min={isoDay(today)} value={day ? isoDay(day) : ""} disabled={disabled}
      onChange={event => {
        const value = event.currentTarget.value;
        setDay(value && event.currentTarget.validity.valid ? new Date(value + "T12:00:00") : null);
      }} /> : <MonthGrid locale={locale} month={month} enabled={(date) => isoDay(date) >= isoDay(today)} picked={day}
      onPick={setDay} onMonth={(step) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1))} />}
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
    <div className="flex flex-wrap items-center gap-2">
      <IPhoneInlineButton appearance="filled" type="submit" className={chatActionClass} disabled={disabled || !day}>{copy.save}</IPhoneInlineButton>
      {Object.keys(saved).length === 0 ? <IPhoneInlineButton appearance="plain" type="button" className="px-2 py-2 text-sm text-muted-foreground"
        disabled={disabled} onClick={() => { onSave(copy.later); setOpen(false); }}>{copy.later}</IPhoneInlineButton> : null}
    </div>
  </form>;
}
