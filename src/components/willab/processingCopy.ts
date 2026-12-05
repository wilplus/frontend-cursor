/** Copy for the post-Take wait. The document language is the app's active UI
 * language when the localized shell is present; the browser language is the
 * safe fallback for isolated screens and older shells. */
export type ProcessingUiLocale = "en" | "pl";

export const PROCESSING_WAIT_COPY: Record<ProcessingUiLocale, string> = {
  en: "Usually about a minute. You can close this screen; processing will continue in the background.",
  pl: "Zwykle trwa to około minuty. Możesz zamknąć ten ekran — przetwarzanie będzie trwało w tle.",
};

export function processingUiLocale(value?: string | null): ProcessingUiLocale {
  const raw =
    value ||
    (typeof document !== "undefined" ? document.documentElement.lang : "") ||
    (typeof navigator !== "undefined" ? navigator.language : "");
  return raw?.toLowerCase().startsWith("pl") ? "pl" : "en";
}

export function processingWaitCopy(value?: string | null): string {
  return PROCESSING_WAIT_COPY[processingUiLocale(value)];
}

const recoveryPolish: Readonly<Record<string, string>> = {
  "Processing your recording": "Przetwarzanie nagrania",
  "Transcribing your take": "Tworzenie transkrypcji nagrania",
  "Building your Ideal Text": "Tworzenie tekstu idealnego",
  "Finding your anchors": "Wyszukiwanie punktów odniesienia",
  "Processing your take": "Przetwarzanie nagrania",
  "Close processing": "Zamknij ekran przetwarzania",
  "in progress": "w toku",
  "Your recording": "Twoje nagranie",
  "Your recording · Take": "Twoje nagranie · Take",
  "Saving…": "Zapisywanie…",
  "Try saving again": "Spróbuj zapisać ponownie",
  "This is taking longer than usual. Your recording is safe and the analysis keeps running on our side, even if you close this.": "To trwa dłużej niż zwykle. Twoje nagranie jest bezpieczne. Analiza będzie trwała w tle po zamknięciu tego ekranu.",
  "Record again": "Nagraj ponownie",
  "Back to Lounge": "Wróć do czatu",
  "Your recording is safe. You can try processing again now, or leave and return later.": "Twoje nagranie jest bezpieczne. Możesz ponowić przetwarzanie teraz lub wrócić później.",
  "Try processing again": "Ponów przetwarzanie",
  "Discard this take": "Odrzuć to nagranie",
  "That take didn't go through.": "Nie udało się przetworzyć tego nagrania.",
  "Your earlier takes are safe — try recording again.": "Twoje wcześniejsze nagrania są bezpieczne. Spróbuj nagrać ponownie.",
  "Restarting…": "Ponowne uruchamianie…",
  "Trying again…": "Ponawianie…",
  "We couldn't finish preparing your feedback.": "Nie udało się dokończyć przygotowywania informacji zwrotnej.",
  "We couldn’t finish preparing your feedback": "Nie udało się dokończyć przygotowywania informacji zwrotnej.",
  "We couldn’t upload your recording.": "Nie udało się przesłać nagrania.",
  "We couldn’t restart processing just now. Your recording is still safe.": "Nie udało się teraz wznowić przetwarzania. Twoje nagranie jest bezpieczne.",
  "That recording is taking longer than expected — it's still processing, check back shortly.": "Przetwarzanie nagrania trwa dłużej niż zwykle. Wróć za chwilę.",
  "Couldn't reach the lab. Check your connection and try again.": "Nie udało się połączyć. Sprawdź połączenie z internetem i spróbuj ponownie.",
  "That take was too short or had no clear speech, so let's try again.": "Nagranie było zbyt krótkie lub mowa była niewyraźna. Spróbuj ponownie.",
  "That file is too large to upload. Try a shorter audio file.": "Ten plik jest zbyt duży do przesłania. Spróbuj przesłać krótsze nagranie.",
  "Something went wrong on our end.": "Wystąpił błąd po naszej stronie.",
  "That reading needs its take. Record a take first.": "Najpierw nagraj próbę potrzebną do tego odczytu.",
  "Empty response from the lab.": "Nie otrzymaliśmy odpowiedzi.",
  "Recording is off because you withdrew your consent. You can turn it back on in Settings.": "Nagrywanie jest wyłączone po wycofaniu zgody. Możesz je ponownie włączyć w Ustawieniach.",
};

/** Translate interface messages while preserving service details and user content. */
export function recoveryText(locale: ProcessingUiLocale, source: string): string {
  if (locale !== "pl") return source;
  const reference = source.match(/ \(Reference: ([^()]+)\)$/);
  const message = reference ? source.slice(0, reference.index) : source;
  const status = message.match(/^Analysis failed \(HTTP (\d{3})\)\. Try again in a moment\.$/);
  const translated = recoveryPolish[message] ?? (status ? `Analiza nie powiodła się (HTTP ${status[1]}). Spróbuj ponownie za chwilę.` : message);
  return reference ? `${translated} (Numer zgłoszenia: ${reference[1]})` : translated;
}
