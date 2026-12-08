"use client";

import IPhoneInlineButton from "@/components/willab/chats/IPhoneInlineButton";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";

type Props = {
  setup: Record<string, unknown> | undefined;
  options: unknown;
  onAnswer: (value: string) => void;
  disabled?: boolean;
};

/** Suggested answers to one pending conversational question. */
export function SpeakingIntroChoices({ setup, options, onAnswer, disabled }: Props) {
  const locale = useUiLocale();
  if (!setup || !Array.isArray(options)) return null;
  const choices = options.filter((value): value is string => typeof value === "string" && value.length <= 100).slice(0, 6);
  if (!choices.length) return null;
  if (setup.step === "format") return (
    <select value="" data-introduction-format
      aria-label={locale === "pl" ? "Rodzaj wystąpienia" : "Kind of talk"}
      disabled={disabled}
      className="self-start rounded-lg border border-border px-3 py-2 text-sm"
      onChange={(event) => onAnswer(event.currentTarget.value)}>
      <option value="" disabled>{locale === "pl" ? "Wybierz rodzaj" : "Choose a format"}</option>
      {choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
    </select>
  );
  const isReadiness = setup.step === "readiness" || setup.step === "readiness_after";
  if (setup.step !== "duration" && !isReadiness) return null;
  const label = isReadiness ? (locale === "pl" ? "Jak się czujesz" : "How ready you feel")
    : locale === "pl" ? "Czas na wypowiedź" : "Speaking time";
  return (
    <div role="group" aria-label={label} data-introduction-choices={String(setup.step)}
      className="flex flex-wrap gap-2">
      {choices.map((choice) => (
        <IPhoneInlineButton appearance="tinted" type="button" className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
          key={choice} disabled={disabled} onClick={() => onAnswer(choice)}>
          {choice}
        </IPhoneInlineButton>
      ))}
    </div>
  );
}

function speakingTime(setup: Record<string, unknown>, locale: "en" | "pl") {
  const duration = setup.duration as { min_seconds?: unknown; max_seconds?: unknown } | undefined;
  if (typeof duration?.min_seconds !== "number" || typeof duration.max_seconds !== "number") {
    return setup.no_duration_limit ? (locale === "pl" ? "Bez limitu czasu" : "No fixed time") : "";
  }
  const minutes = new Intl.NumberFormat(locale, { style: "unit", unit: "minute", maximumFractionDigits: 1 });
  const first = duration.min_seconds / 60;
  const last = duration.max_seconds / 60;
  if (first === last) return minutes.format(last);
  return typeof minutes.formatRange === "function" ? minutes.formatRange(first, last) : `${minutes.format(first)}–${minutes.format(last)}`;
}

export function IntroductionOutcome({ setup, completed, locale }: {
  setup: Record<string, unknown> | undefined;
  completed: unknown;
  locale: "en" | "pl";
}) {
  if (!setup || setup.introduction !== true || (setup.step !== "ready" && completed !== true)) return null;
  const text = (field: string) => typeof setup[field] === "string" ? setup[field] : "";
  const where: Record<string, string> = locale === "pl"
    ? { stage: "Na scenie", online: "Online", consultation: "Konsultacja", one_on_one: "Rozmowa w cztery oczy", solo: "Próba w pojedynkę" }
    : { stage: "On stage", online: "Online", consultation: "Consultation", one_on_one: "One-on-one", solo: "Practising alone" };
  const date = setup.deadline && typeof setup.deadline === "object" && "day" in setup.deadline ? setup.deadline : null;
  const when = date ? [date.day, "time" in date ? date.time : null, "zone" in date ? date.zone : null].filter(Boolean).join(" ")
    : locale === "pl" ? "Do ustalenia" : "To be decided";
  const setting = text("setting");
  const audienceAndSetting = setting === "solo" ? where.solo
    : [text("audience"), where[setting] ?? setting].filter(Boolean).join(" · ");
  const rows = [
    [locale === "pl" ? "Temat" : "Topic", text("topic_label") || text("topic")],
    [locale === "pl" ? "Słuchacze i sytuacja" : "Audience and setting", audienceAndSetting],
    [locale === "pl" ? "Cel" : "Goal", text("goal")],
    [locale === "pl" ? "Rodzaj wystąpienia" : "Format", text("format")],
    [locale === "pl" ? "Czas na wypowiedź" : "Speaking time", speakingTime(setup, locale)],
    [locale === "pl" ? "Jak się teraz czujesz" : "How it feels now", text("feeling")],
    [locale === "pl" ? "Termin" : "Speaking date", when],
  ];
  return <dl data-introduction-outcome className="mr-auto grid max-w-[86%] gap-1 px-2 py-1 text-[13px] leading-relaxed">
    {rows.filter(([, detail]) => Boolean(detail)).map(([label, detail]) => <div key={String(label)} className="flex min-w-0 flex-wrap gap-x-2">
      <dt className="font-medium"><span aria-hidden="true">✓ </span>{label}</dt>
      <dd className="min-w-0 break-words text-muted-foreground">{detail}</dd>
    </div>)}
  </dl>;
}
