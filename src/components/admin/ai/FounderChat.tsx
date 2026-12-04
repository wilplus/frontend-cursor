"use client";

import { useEffect, useRef, useState } from "react";
import MediaPlayer from "@/components/results/MediaPlayer";
import ChatComposer from "@/components/willab/chats/ChatComposer";
import type { ReviewedRealTake } from "@/components/willab/chats/training/RealTakeDesk";
import { patternInput, patternRequest } from "@/components/willab/chats/training/speakingPatterns";
import { Bubble, choiceBubble } from "@/components/willab/chats/training/ui";
import { useComposerVoice } from "@/components/willab/chats/useComposerVoice";
import { bffFetch } from "@/lib/api/bffFetch";
import { ComparePause, founderChatPath as PATH, PauseResult, SaveComparison, type PauseComparison, type SavedWork } from "./FounderWork";
import TrainingDataPreview from "./TrainingDataPreview";

const button = (primary = false) => `${choiceBubble(primary)} self-start`;

type Demo = { id: string; filename: string; duration_ms: number; measured: boolean };
type Message = ({ kind: "demonstration" } & Demo) | {
  kind: "exchange"; id: string; question: string; reply: string; comparison?: PauseComparison; historical_comparison?: boolean;
};
type Approval = { delivery: string; version: number; demo?: Demo };
type Chat = {
  clip: { title: string; words: string; observation: string; url: string; start_ms: number; end_ms: number; source_url?: string };
  messages: Message[];
  approval?: Approval;
  take_approval_version?: number;
  activity?: SavedWork[];
  delivery?: string;
  can_ask: boolean;
};

const copy = (pl: boolean) => pl ? {
  loading: "Wczytywanie rozmowy…", error: "Nie udało się otworzyć lub zapisać rozmowy.", retry: "Spróbuj ponownie",
  record: "Nagraj demonstrację", attach: "Wgraj nagranie", ask: "Zapytaj o ten fragment", pending: "Model GPT czeka na potwierdzenie.",
  original: "Odtwórz oryginał", observation: "Zapisana obserwacja", demo: "Demonstracja trenera", measured: "VPC gotowe", unmeasured: "Pomiar niedostępny",
  delivery: "Wskazówka dotycząca sposobu mówienia", accept: "Przyjmij do biblioteki", back: "Wstecz",
  review: "Edytuj ocenę", takes: "Oceń ujęcie", saved: "Przyjęte do biblioteki", version: "Wersja", source: "Nagranie FOSDEM",
} : {
  loading: "Loading chat…", error: "Couldn’t open or save this chat.", retry: "Try again",
  record: "Record coach demonstration", attach: "Upload recording", ask: "Ask about this clip", pending: "GPT model awaiting confirmation.",
  original: "Play original", observation: "Saved observation", demo: "Coach demonstration", measured: "VPC ready", unmeasured: "Measurement unavailable",
  delivery: "Delivery guidance", accept: "Accept in Library", back: "Back",
  review: "Edit review", takes: "Review a Take", saved: "Accepted in Library", version: "Version", source: "FOSDEM recording",
};

function coordinates(reference?: ReviewedRealTake): Record<string, string> {
  return reference ? { take_id: reference.takeId, review_id: reference.reviewId } : {};
}

function readChat(reference?: ReviewedRealTake) {
  const query = new URLSearchParams(coordinates(reference));
  return patternRequest<Chat>(query.size ? `${PATH}?${query}` : PATH);
}

export function useFounderChat(reference?: ReviewedRealTake, enabled = true) {
  const [chat, setChat] = useState<Chat | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const takeId = reference?.takeId;
  const reviewId = reference?.reviewId;
  useEffect(() => {
    let active = true;
    setChat(null); setFailed(false);
    if (!enabled) return;
    void readChat(takeId && reviewId ? { takeId, reviewId } : undefined)
      .then((value) => { if (active) setChat(value); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [takeId, reviewId, attempt, enabled]);
  return { chat, setChat, failed, retry: () => setAttempt((number) => number + 1) };
}

function Original({ clip, language, onError }: { clip: Chat["clip"]; language: ReturnType<typeof copy>; onError?: () => void }) {
  return <div className="space-y-2">
    <h2 className="m-0 text-lg font-semibold">{clip.title}</h2>
    <MediaPlayer src={clip.url} compact label={language.original} startOffsetMs={clip.start_ms}
      durationMs={clip.end_ms - clip.start_ms} onError={onError} />
    <p className="m-0 break-words">{clip.words}</p>
    {clip.source_url ? <a href={clip.source_url} className="text-sm underline underline-offset-4" target="_blank" rel="noreferrer">{language.source}</a> : null}
    <details className="text-sm"><summary>{language.observation}</summary><p className="m-0 break-words">{clip.observation}</p></details>
  </div>;
}

function AudioFile({ demo, language }: { demo: Demo; language: ReturnType<typeof copy> }) {
  return <div className="min-w-0 space-y-1 rounded-xl border border-border p-3">
    <p className="m-0 break-all text-sm">{demo.filename} · {demo.measured ? language.measured : language.unmeasured}</p>
    <MediaPlayer src={`${PATH}/audio/${encodeURIComponent(demo.id)}`} compact label={language.demo} durationMs={demo.duration_ms} />
  </div>;
}

export function AuditLibraryRow({ pl, chat, onOpen }: { pl: boolean; chat: Chat; onOpen: () => void }) {
  return <button type="button" className="rounded-lg border border-border px-3 py-2 text-left hover:bg-muted" onClick={onOpen}>
    <span className="block text-sm font-medium">{chat.clip.title}</span>
    <span className="block break-words text-sm text-muted-foreground">{copy(pl).saved} · {chat.clip.words}</span>
  </button>;
}

export function AuditLibraryExample({ pl, onBack, onChat }: { pl: boolean; onBack: () => void; onChat: () => void }) {
  const language = copy(pl);
  const { chat, failed, retry } = useFounderChat();
  return <section className="flex flex-col gap-3">
    <button type="button" className={button()} onClick={onBack}>{language.back}</button>
    {failed ? <button type="button" onClick={retry} className={button()}>{language.retry}</button> : null}
    {!chat && !failed ? <p role="status">{language.loading}</p> : null}
    {chat && (chat.approval ? <>
      <button type="button" className={button()} onClick={onChat}>{pl ? "Otwórz na czacie" : "Open in Chat"}</button>
      <Original clip={chat.clip} language={language} />
      <p role="status" className="m-0 text-sm">{language.saved} · {language.version} {chat.approval.version}</p>
      <Bubble>{chat.approval.delivery}</Bubble>
      {chat.approval.demo ? <AudioFile demo={chat.approval.demo} language={language} /> : null}
    </> : <Bubble>{language.error}</Bubble>)}
  </section>;
}

function LibraryReceipt({ pl, reference, version, disabled }: {
  pl: boolean; reference?: ReviewedRealTake; version: number; disabled: boolean;
}) {
  const language = copy(pl);
  return <>
    <p role="status" className="m-0 text-sm">{language.saved} · {language.version} {version}</p>
    {reference && <TrainingDataPreview key={version} pl={pl} reference={reference} disabled={disabled} />}
  </>;
}

export default function FounderChat({ pl, reference, onReview, onBrowseTakes }: {
  pl: boolean; reference?: ReviewedRealTake; onReview: () => void; onBrowseTakes: () => void;
}) {
  const language = copy(pl);
  const { chat, setChat, failed, retry } = useFounderChat(reference);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [edit, setEdit] = useState<string>();
  const active = useRef(false);
  const latestCommand = useRef<{ payload: string; id: string } | undefined>(undefined);
  const fileCommands = useRef(new WeakMap<File, string>());
  const scope = reference?.reviewId ?? "katie-audit";
  const delivery = edit ?? chat?.approval?.delivery ?? chat?.delivery ?? "";

  async function submit(payload: object | FormData) {
    if (active.current) return false;
    active.current = true; setBusy(true); setProblem("");
    try {
      if (payload instanceof FormData) {
        const answer = await bffFetch(PATH, { cache: "no-store", method: "POST", body: payload, timeoutMs: 55_000 });
        if (answer.kind !== "response" || !answer.ok) throw new Error(language.error);
        setChat(answer.body as Chat);
      } else {
        const key = JSON.stringify(payload);
        if (latestCommand.current?.payload !== key) latestCommand.current = { payload: key, id: crypto.randomUUID() };
        setChat(await patternRequest<Chat>(PATH, "POST", { ...coordinates(reference), ...payload, id: latestCommand.current.id }, 55_000));
        latestCommand.current = undefined;
      }
      return true;
    } catch (error) {
      setProblem(error instanceof Error ? error.message : language.error);
      return false;
    } finally { active.current = false; setBusy(false); }
  }

  function attach(audio: Blob, filename: string, id: string) {
    const form = new FormData();
    form.set("id", id);
    form.set("audio", audio, filename);
    for (const [name, value] of Object.entries(coordinates(reference))) form.set(name, value);
    return submit(form);
  }

  function attachFile(file: File) {
    const id = fileCommands.current.get(file) ?? crypto.randomUUID();
    fileCommands.current.set(file, id);
    return attach(file, file.name, id);
  }

  const voice = useComposerVoice({
    enabled: Boolean(chat), held: busy, scope, label: language.record,
    prepareOnStop: true, maxSeconds: 45,
    onSend: async (audio, _duration, id) => id ? attach(audio, audio.type.includes("mp4") ? "coach-demo.m4a" : "coach-demo.webm", id) : false,
  });

  if (!chat) return failed ? <button type="button" className={button()} onClick={retry}>{language.retry}</button>
    : <p role="status">{language.loading}</p>;

  const latestDemo = chat.messages.findLast((message) => message.kind === "demonstration");
  const latestComparison = chat.messages.findLast((message) => message.kind === "exchange" && message.comparison && !message.historical_comparison);
  const held = busy || Boolean(voice.recording);
  const approvedVersion = chat.approval?.version ?? chat.take_approval_version;
  const sameApproval = chat.approval?.demo?.id === latestDemo?.id && chat.approval?.delivery === delivery.trim();
  return <section className="flex flex-col gap-3">
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button()} disabled={held} onClick={onBrowseTakes}>{language.takes}</button>
      {reference ? <button type="button" className={button()} disabled={held} onClick={onReview}>{language.review}</button> : null}
    </div>
    <Original clip={chat.clip} language={language} onError={reference ? retry : undefined} />
    <div role="log" aria-label="Chat" className="flex flex-col gap-2">
      {chat.messages.map((message) => message.kind === "demonstration" ? <div key={message.id} className="max-w-full self-end">
        <AudioFile demo={message} language={language} />
      </div> : <div key={message.id} className="flex flex-col gap-2">
        <Bubble className="self-end">{message.question}</Bubble>
        {message.comparison ? <div className="self-start rounded-xl bg-muted p-3">
          <PauseResult pl={pl} result={message.comparison} />
          {message.historical_comparison ? <details className="mt-2 text-sm text-muted-foreground">
            <summary>{pl ? "Skorygowano na podstawie czasów słów" : "Corrected using aligned word timings"}</summary>
            <p className="mb-0 whitespace-pre-wrap">{message.reply}</p>
          </details> : null}
        </div> : <Bubble>{message.reply}</Bubble>}
        {message.id === latestComparison?.id && message.comparison?.demo_id ? <SaveComparison
          pl={pl} id={message.id} result={message.comparison} activity={chat.activity ?? []} disabled={held} submit={submit} /> : null}
      </div>)}
      {latestDemo ? <ComparePause key={latestDemo.id} pl={pl} initialWord={reference ? "" : "plus"}
        demoId={latestDemo.id} disabled={held} submit={submit} /> : null}
      {!reference && latestDemo ? <form className="flex flex-col gap-2" onSubmit={async (event) => {
        event.preventDefault();
        if (await submit({ action: "approve", delivery, demo_id: latestDemo.id })) setEdit(undefined);
      }}>
        <label className="flex flex-col gap-1">{language.delivery}
          <textarea className={patternInput} value={delivery} maxLength={2000}
            onChange={(event) => setEdit(event.target.value)} />
        </label>
        <button type="submit" disabled={held || !delivery.trim() || sameApproval} className={button(true)}>{language.accept}</button>
      </form> : null}
      {approvedVersion ? <LibraryReceipt pl={pl} version={approvedVersion} reference={reference} disabled={held} /> : null}
    </div>
    <ChatComposer inputLabel={language.ask} placeholder={language.ask} maxLength={1200}
      mic={voice.mic} recording={voice.recording} transcribing={voice.sending} busy={busy}
      onSend={chat.can_ask ? (question) => submit({ action: "ask", question }) : undefined}
      textDisabled={!chat.can_ask}
      files={[{ label: language.attach, accept: "audio/*", sendFile: attachFile }]}
      status={voice.retry ? <button type="button" className={button()} onClick={() => void voice.retry?.()}>{language.retry}</button>
        : problem || voice.error ? <p role="alert" className="text-sm text-destructive">{problem || voice.error}</p> : undefined} />
    {!chat.can_ask ? <p className="m-0 text-sm text-muted-foreground">{language.pending}</p> : null}
  </section>;
}
