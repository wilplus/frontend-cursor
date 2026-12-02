"use client";

import { monthTitle } from "@/lib/willab/planCopy";

/* Shared date grid for choosing a day. */

export const HEAD = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const POLISH_HEAD = ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"];

export function sameDay(a: Date | null, b: Date | null): boolean {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function todayLocal(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

export function MonthGrid({
  month,
  enabled,
  picked,
  deadline,
  kickoff,
  onPick,
  onMonth,
  large = false,
  locale = "en",
}: {
  month: Date;
  enabled: (day: Date) => boolean;
  picked: Date | null;
  deadline?: Date | null;
  kickoff?: Date | null;
  onPick: (day: Date) => void;
  onMonth: (step: number) => void;
  large?: boolean;
  locale?: "en" | "pl";
}) {
  const lead = (month.getDay() + 6) % 7;
  const dim = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = todayLocal();
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: dim }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const earliest = startOfMonth(today);
  const polish = locale === "pl";
  const title = polish ? new Intl.DateTimeFormat("pl", { month: "long", year: "numeric" }).format(month)
    : monthTitle(month);
  return (
    <div className="flex flex-col gap-1">
      <div className={`flex items-center justify-between font-semibold ${large ? "mb-2 text-[16px]" : "text-[15px]"}`}>
        <button
          type="button"
          aria-label={polish ? "Poprzedni miesiąc" : "Earlier month"}
          disabled={month <= earliest}
          onClick={() => onMonth(-1)}
          className={`${large ? "h-9 w-9" : "h-[30px] w-[30px]"} rounded-full text-[18px] disabled:opacity-30`}
        >
          ‹
        </button>
        <span>{title}</span>
        <button
          type="button"
          aria-label={polish ? "Następny miesiąc" : "Later month"}
          onClick={() => onMonth(1)}
          className={`${large ? "h-9 w-9" : "h-[30px] w-[30px]"} rounded-full text-[18px]`}
        >
          ›
        </button>
      </div>
      <div className={`grid grid-cols-7 text-center ${large ? "gap-1" : "gap-0.5"}`}>
        {(polish ? POLISH_HEAD : HEAD).map((h) => (
          <div key={h} className="py-1 text-[12px] text-[#8A8A8A] dark:text-muted-foreground">
            {h}
          </div>
        ))}
        {cells.map((day, i) =>
          day ? (
            <button
              key={i}
              type="button"
              disabled={!enabled(day)}
              aria-pressed={sameDay(day, picked)}
              onClick={() => onPick(day)}
              className={[
                "relative rounded-full font-medium disabled:cursor-default disabled:text-[#CFCFCF]",
                large ? "h-[42px] text-[15px]" : "h-[34px] text-[14px]",
                sameDay(day, picked) ? "bg-[#121212] dark:bg-cta dark:text-cta-foreground text-white" : "hover:bg-[#F2F2F2]",
                sameDay(day, deadline ?? null) ? "font-bold text-[#C2410C] dark:text-[#ff8a4c] shadow-[inset_0_0_0_2px_#FF640A]" : "",
                sameDay(day, today) && !sameDay(day, picked) ? "shadow-[inset_0_0_0_1px_#D0D0D0]" : "",
              ].join(" ")}
            >
              {day.getDate()}
              {sameDay(day, kickoff ?? null) ? (
                <span className="absolute bottom-[3px] left-1/2 -ml-[2px] h-1 w-1 rounded-full bg-[#2E9D63]" aria-hidden />
              ) : null}
            </button>
          ) : (
            <div key={i} />
          ),
        )}
      </div>
    </div>
  );
}
