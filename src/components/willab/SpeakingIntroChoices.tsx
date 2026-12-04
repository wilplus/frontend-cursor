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
