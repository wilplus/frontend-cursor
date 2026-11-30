"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import type { LoungeMessage } from "@/services/api/loungeMessages";
import { fetchVvBaseline, continueVvBaseline, reportVvBaseline, uploadVvBaseline, type VvBaseline, type VvReport } from "@/services/api/vvBaseline";
import { wordsAlways, type LoungePlace } from "./chats/loungePlace";
import { ConversationBubble } from "./chats/TakeConversation";
import type { useComposerVoice } from "./chats/useComposerVoice";
import { chatActionClass } from "./chats/chatAction";

export const WARMUP_COPY = {
  en: {
    setup: "Let’s establish your voice baseline.",
    upload: "Upload a recording",
    questions: "Answer a few questions",
    more: "Answer a few more questions",
    continue: "Continue with what we have",
    opener: "Tell me about an ordinary part of your day.",
    followup: "Tell me about a moment when speaking took more effort.",
    hint: "Say it as if you were telling a friend.",
    baseline: "Voice baseline",
    checking: "Checking your recording…",
    failed: "I couldn’t use that recording. Try another or answer a few questions.",
    missing: "A few voice references are still missing. More samples could make feedback on managing nerves more personal.",
    ready: "You’re ready for your first Take.",
    firstTake: "Start first Take",
    left: "left",
    minimum: "Minimum met",
    energy: "How much energy did you feel while speaking?",
    feeling: "How did it feel while you were speaking?",
    labels: { low: "Low", medium: "Medium", high: "High", unsure: "Not sure", pleasant: "Pleasant", neutral: "Neutral", unpleasant: "Unpleasant", mixed: "Mixed" },
  },
  pl: {
    setup: "Ustalmy punkt odniesienia dla Twojego głosu.",
    upload: "Wgraj nagranie",
    questions: "Odpowiedz na kilka pytań",
    more: "Odpowiedz na kilka dodatkowych pytań",
    continue: "Kontynuuj z tym, co mamy",
    opener: "Opowiedz mi o zwykłej części swojego dnia.",
    followup: "Opowiedz o chwili, w której mówienie wymagało od Ciebie więcej wysiłku.",
    hint: "Powiedz to tak, jakbyś mówił do znajomego.",
    baseline: "Punkt odniesienia głosu",
    checking: "Sprawdzam Twoje nagranie…",
    failed: "Nie udało mi się wykorzystać nagrania. Spróbuj innego lub odpowiedz na kilka pytań.",
    missing: "Brakuje kilku punktów odniesienia. Dodatkowe próbki pomogą dopasować wskazówki dotyczące radzenia sobie z tremą.",
    ready: "Możesz nagrać pierwsze podejście.",
    firstTake: "Nagraj pierwsze podejście",
    left: "pozostało",
    minimum: "Minimum osiągnięte",
    energy: "Ile energii czułeś podczas mówienia?",
    feeling: "Jak się czułeś podczas mówienia?",
    labels: { low: "Niska", medium: "Średnia", high: "Wysoka", unsure: "Nie wiem", pleasant: "Przyjemnie", neutral: "Neutralnie", unpleasant: "Nieprzyjemnie", mixed: "Różnie" },
  },
};

export default function WarmupBubble({ question, hint = false }: { question?: string; hint?: boolean }) {
  const copy = WARMUP_COPY[useUiLocale()];
  return <div data-warmup-bubble="" className="flex flex-col gap-2">
    <ConversationBubble>{question || copy.opener}</ConversationBubble>
    {hint ? <ConversationBubble>{copy.hint}</ConversationBubble> : null}
  </div>;
}

export function VoiceSetupOpening({ onUpload, onQuestions }: { onUpload: () => void; onQuestions: () => void }) {
  const copy = WARMUP_COPY[useUiLocale()];
  return <div data-voice-setup-opening="" className="mx-auto my-auto w-full max-w-md py-4 text-center text-[15px] leading-relaxed">
    <p>{copy.setup}</p>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button type="button" className={cn(chatActionClass, "w-full")} onClick={onUpload}>
        <Upload className="size-4 shrink-0" aria-hidden />{copy.upload}
      </button>
      <button type="button" className={cn(chatActionClass, "w-full")} onClick={onQuestions}>
        <Mic className="size-4 shrink-0" aria-hidden />{copy.questions}
      </button>
    </div>
  </div>;
}

export function VoiceSetupResult({ ready, busy, onContinue, onQuestions }: {
  ready: boolean; busy: boolean; onContinue: () => void; onQuestions: () => void;
}) {
  const copy = WARMUP_COPY[useUiLocale()];
  return <ConversationBubble>
    <p>{ready ? copy.ready : copy.missing}</p>
    <div className="flex flex-wrap gap-2">
      {!ready ? <button type="button" className={chatActionClass} disabled={busy} onClick={onQuestions}>{copy.more}</button> : null}
      <button type="button" className={chatActionClass} disabled={busy} onClick={onContinue}>{ready ? copy.firstTake : copy.continue}</button>
    </div>
  </ConversationBubble>;
}

const REPORT_OPTIONS = {
  energy: ["low", "medium", "high", "unsure"],
  feeling: ["pleasant", "neutral", "unpleasant", "mixed", "unsure"],
} as const;

export function VoiceSetupReport({ report, busy, onReport }: { report: VvReport; busy: boolean; onReport: (value: string) => void }) {
  const copy = WARMUP_COPY[useUiLocale()];
  return <>
    <ConversationBubble>{copy[report.kind]}</ConversationBubble>
    <div className="flex flex-wrap justify-end gap-2">
      {REPORT_OPTIONS[report.kind].map((option) => <button key={option} type="button" className={chatActionClass}
        disabled={busy} onClick={() => onReport(option)}>{copy.labels[option]}</button>)}
    </div>
  </>;
}

export function VoiceSetupClock({ remaining, elapsedMs = 0 }: { remaining: number; elapsedMs?: number }) {
  const copy = WARMUP_COPY[useUiLocale()];
  const seconds = Math.max(0, Math.ceil(remaining - elapsedMs / 1000));
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 px-1 text-sm text-muted-foreground">
    <span>{copy.baseline}</span>
    <span role="timer" className="whitespace-nowrap tabular-nums text-foreground">{seconds ? `${time} ${copy.left}` : copy.minimum}</span>
  </div>;
}

const INACTIVE: VvBaseline = { ready: false, progress: 0, recording_locked: false };

export function useWarmupStatus(signedIn: boolean, userId: string | null, sending: boolean) {
  const [saved, setSaved] = useState<{ userId: string | null; status: VvBaseline } | null>(null);
  const latest = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++latest.current;
    if (!signedIn) return;
    const status = await fetchVvBaseline();
    if (status && request === latest.current) setSaved({ userId, status });
  }, [signedIn, userId]);
  useEffect(() => {
    void refresh().catch(() => undefined);
  }, [refresh, sending]);
  return { status: signedIn && saved?.userId === userId ? saved.status : INACTIVE, refresh };
}

export function warmupInChat(status: VvBaseline, place: LoungePlace | null,
                              hosted: string | null, own: unknown) {
  return status.recording_locked && !hosted && !own && !wordsAlways(place);
}

function isVoiceSetupReceipt(message: LoungeMessage) {
  return message.role === "bot" && message.metadata?.vv_setup_receipt === true;
}

export function latestWarmupQuestion(active: boolean, messages: readonly LoungeMessage[]) {
  return active ? messages.findLast((message) =>
    message.role === "bot" && message.metadata?.chat_mode === "small_talk"
    && !isVoiceSetupReceipt(message) && message.metadata?.vv_warmup && message.body.trim()) : undefined;
}

export function legacyFirstTakeWelcome(message: LoungeMessage) {
  return Boolean(message.metadata?.plan) && (
    message.body.includes("We'd like to learn what you know and what you could teach others.")
    || message.body.startsWith("Your first Take is a short introduction:")
    || message.body.startsWith("Wozniak built the computer;")
    || message.body.startsWith("Record somewhere quiet, where you'd usually take a call")
  );
}


export function useVoiceSetup({ signedIn, userId, sending, place, hosted, own, speakingCoach, reload }: {
  signedIn: boolean;
  userId: string | null;
  sending: boolean;
  place: LoungePlace | null;
  hosted: string | null;
  own: string | null;
  speakingCoach: boolean;
  reload: () => Promise<void>;
}) {
  const locale = useUiLocale();
  const { status, refresh } = useWarmupStatus(signedIn, userId, sending);
  const location = speakingCoach ? "speaking" : place;
  const ownChat = speakingCoach ? null : own;
  const active = warmupInChat(status, location, hosted, ownChat);
  const [question, setQuestion] = useState<"first" | "more" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const running = useRef(false);

  async function run(action: () => Promise<VvBaseline | null>, follow?: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(false);
    try {
      if (!await action()) setError(true);
      await Promise.all([refresh(), follow?.()]);
    } catch {
      setError(true);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  const report = active ? status.report : null;
  const offer = active && !report && status.can_continue && question === null;
  const ready = status.first_take && !status.recording_locked && !hosted && !ownChat && !wordsAlways(location);
  const opening = active && !report && !offer && !question;
  const openUpload = active ? () => input.current?.click() : undefined;
  const pickFile = (file: File) => run(() => uploadVvBaseline(file, locale), async () => {
    await reload();
    setQuestion(null);
  });
  const onReport = (value: string) => {
    if (report) void run(() => reportVvBaseline(report, value));
  };
  return { status, active, question, setQuestion, busy, error, report, offer, ready, opening,
    input, openUpload, pickFile, onReport, continueSetup: () => void run(continueVvBaseline), copy: WARMUP_COPY[locale] };
}

type VoiceSetup = ReturnType<typeof useVoiceSetup>;

export function VoiceSetupThread({ setup, hasQuestion, onStart }: { setup: VoiceSetup; hasQuestion: boolean; onStart: () => void }) {
  const { active, busy, copy, error, offer, onReport, openUpload, opening, question, ready, report, setQuestion } = setup;
  return <>
    {opening && !hasQuestion && !busy && openUpload ? <VoiceSetupOpening onUpload={openUpload} onQuestions={() => setQuestion("first")} /> : null}
    {active && question && !report ? <WarmupBubble hint question={question === "more" ? copy.followup : undefined} /> : null}
    {busy ? <ConversationBubble>{copy.checking}</ConversationBubble> : null}
    {error ? <ConversationBubble>{copy.failed}</ConversationBubble> : null}
    {report ? <VoiceSetupReport report={report} busy={busy} onReport={onReport} /> : null}
    {offer && !busy ? <VoiceSetupResult ready={false} busy={busy}
      onContinue={setup.continueSetup} onQuestions={() => setQuestion("more")} /> : null}
    {ready ? <VoiceSetupResult ready busy={false} onContinue={onStart} onQuestions={() => {}} /> : null}
  </>;
}

export function VoiceSetupFile({ setup }: { setup: VoiceSetup }) {
  if (!setup.active) return null;
  return <input type="file" ref={setup.input} hidden accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm" onChange={(event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void setup.pickFile(file);
  }} />;
}

export function voiceSetupMic(setup: VoiceSetup, hasQuestion: boolean, voice: ReturnType<typeof useComposerVoice>) {
  if (setup.opening && !hasQuestion) {
    return { ...voice, mic: { start: () => setup.setQuestion("first"), label: setup.copy.questions } };
  }
  if (setup.report || setup.offer) return { ...voice, mic: undefined };
  return voice;
}

export function showSetupRow(message: LoungeMessage, question: LoungeMessage | undefined, paired: boolean, draw: () => React.ReactNode) {
  if (isVoiceSetupReceipt(message) || legacyFirstTakeWelcome(message) || paired) return null;
  if (message === question) return <WarmupBubble question={message.body} />;
  return draw();
}
