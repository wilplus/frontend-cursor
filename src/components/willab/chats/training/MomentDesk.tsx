"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight, Plus, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { bffFetch } from "@/lib/api/bffFetch";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import ChatComposer from "../ChatComposer";
import { useComposerVoice } from "../useComposerVoice";
import { fileName } from "./ShapeFix";
import { RealTakeList, RealTakeReview, type OpenRealTake, type ReviewedRealTake } from "./RealTakeDesk";
import { Bubble, choiceBubble } from "./ui";
import { patternInput, patternRequest, speakingPatternPath } from "./speakingPatterns";

/* The admin place that replaces Act it and the Corpus tab (N722).
   Waiting room, record a moment, the before and after, and the library.
   The recording still goes through the acted import. The after is the
   same Praat-guided rewrite. Nothing here is a new pipeline. */

export type DeskRoom = "waiting" | "library";
type MomentKind = "error" | "praise";
type Clip = { snippet_id: string; words: string; duration_ms: number; src: string | null; vv?: unknown };
type Row = {
  session_id: string; pattern: string; role?: string; kind?: string; status: string;
  snippet_id?: string | null; pair_of?: string | null; accepted?: boolean; vv?: boolean;
  duration_ms?: number; words?: string; src?: string | null; clips: Clip[];
};
type Desk = { recordings: Row[]; names: string[] };
type After = {
  line?: string; audio?: string | null; snippet_id?: string; receipt?: string; saved?: boolean;
  guided?: string | null; check?: { moved?: boolean };
};

const ACTED = `${speakingPatternPath}/acted`;
const MAX_SECONDS = 180;

const COPY = {
  errors: ["Errors", "Błędy"],
  praises: ["Praises", "Pochwały"],
  record: ["Record a moment", "Nagraj moment"],
  which: ["Error or praise?", "Błąd czy pochwała?"],
  error: ["Error", "Błąd"],
  praise: ["Praise", "Pochwała"],
  name: ["Name it yourself", "Nazwij to sam"],
  import: ["Import audio", "Wgraj nagranie"],
  next: ["Next", "Dalej"],
  keep: ["Save recording", "Zapisz nagranie"],
  openingMic: ["Opening the microphone…", "Włączanie mikrofonu…"],
  started: ["Recording started", "Nagrywanie rozpoczęte"],
  finished: ["Recording finished", "Nagrywanie zakończone"],
  measure: ["Measure", "Zmierz"],
  open: ["Open", "Otwórz"],
  recorded: ["Recorded", "Nagrane"],
  off: ["VV suite off", "Zestaw VV wyłączony"],
  on: ["VV suite active", "Zestaw VV włączony"],
  accepted: ["Accepted", "Przyjęte"],
  before: ["Before", "Przed"],
  after: ["After", "Po"],
  accept: ["Accept", "Przyjmij"],
  better: ["Record a better take", "Nagraj lepsze ujęcie"],
  betterTake: ["Better take", "Lepsze ujęcie"],
  rewrite: ["Rewrite the text", "Przepisz tekst"],
  tell: ["Tell the voice how", "Powiedz głosowi jak"],
  playFirst: ["Play the after before you accept it.", "Odtwórz wersję „po”, zanim ją przyjmiesz."],
  remove: ["Remove", "Usuń"],
  moved: ["The guided voice moved toward the right way.", "Prowadzony głos przesunął się w stronę właściwego sposobu."],
  still: ["The guided voice did not move toward the right way.", "Prowadzony głos nie przesunął się w stronę właściwego sposobu."],
  noPair: ["No acted pair yet. The voice was guided from a default.", "Nie ma jeszcze pary. Głos poprowadzono z ustawienia domyślnego."],
  back: ["Back", "Wstecz"],
  empty: ["Nothing is waiting.", "Nic nie czeka."],
  emptyLib: ["The library is empty.", "Biblioteka jest pusta."],
  loading: ["Loading…", "Wczytywanie…"],
  writing: ["Writing out your words…", "Spisuję Twoje słowa…"],
  failed: ["Couldn’t write out that recording. Record it again.", "Nie udało się spisać tego nagrania. Nagraj jeszcze raz."],
  stuck: ["Couldn’t finish writing out that recording.", "Nie udało się spisać tego nagrania."],
  retry: ["Try again", "Spróbuj ponownie"],
} as const;

const action = "inline-flex min-h-11 max-w-full items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold disabled:opacity-50";
const primaryAction = `${action} bg-foreground text-background hover:bg-foreground/90`;
const quietAction = `${action} text-foreground hover:bg-muted`;

function say(locale: string, key: keyof typeof COPY): string {
  const pair = COPY[key];
  return locale === "pl" ? pair[1] : pair[0];
}

function clock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

async function loadDesk(): Promise<Desk> {
  return patternRequest<Desk>(ACTED);
}

async function actedStatus(id: string): Promise<Row | null> {
  const result = await bffFetch(`${ACTED}/${encodeURIComponent(id)}`, {
    cache: "no-store", timeoutMs: 15_000,
  }).catch(() => null);
  if (!result || result.kind !== "response" || !result.ok) return null;
  const row = result.body as Row | null;
  return row?.session_id === id && Array.isArray(row.clips) &&
    ["processing", "ready", "failed"].includes(row.status) ? row : null;
}

function keepLatest(desk: Desk | null, row: Row): Desk {
  return { names: desk?.names ?? [], recordings: [row, ...(desk?.recordings ?? [])
    .filter((item) => item.session_id !== row.session_id)] };
}

export default function MomentDesk({ room, navigation, onWaiting, showRealTakes = true, onChat, onApproved, onOpenRealTake, libraryExtra }: {
  room: DeskRoom; navigation: ReactNode; onWaiting: () => void; showRealTakes?: boolean;
  onChat?: (reference: ReviewedRealTake) => void; onApproved?: (reference: ReviewedRealTake) => void;
  onOpenRealTake?: (reference: OpenRealTake) => void; libraryExtra?: ReactNode;
}) {
  const locale = useUiLocale();
  const [desk, setDesk] = useState<Desk | null>(null);
  const [kind, setKind] = useState<MomentKind>("error");
  const [screen, setScreen] = useState<"list" | "record" | "moment">("list");
  const [captureFromFile, setCaptureFromFile] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [following, setFollowing] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [real, setReal] = useState<OpenRealTake | null>(null);

  const refresh = () => void loadDesk().then(setDesk).catch(() => setNotice(say(locale, "failed")));
  useEffect(() => {
    let live = true;
    void loadDesk().then((got) => { if (live) setDesk(got); }).catch(() => { if (live) setNotice(say(locale, "failed")); });
    return () => { live = false; };
  }, [locale]);

  // Words can be ready a little before the worker stores VV. Refresh only
  // the new recording while the Waiting room is visible.
  useEffect(() => {
    if (!following) return;
    let active = true;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      const row = await actedStatus(following);
      if (!active) return;
      if (row && row.status !== "processing") setDesk((current) => keepLatest(current, row));
      if (row?.vv || row?.status === "failed" || ++attempts >= 10) setFollowing(null);
      else timer = setTimeout(() => void check(), 2000);
    };
    timer = setTimeout(() => void check(), 2000);
    return () => { active = false; clearTimeout(timer); };
  }, [following]);

  function showSaved(selected: MomentKind, id: string, row?: Row) {
    setKind(selected);
    onWaiting();
    setScreen("list");
    if (row) setDesk((current) => keepLatest(current, row));
    else refresh();
    setFollowing(row?.vv ? null : id);
  }

  const rows = (desk?.recordings ?? []).filter((row) => (row.role ?? "error") !== "correct" && (row.kind ?? "error") === kind);
  const waiting = rows.filter((row) => !row.accepted);
  const library = rows.filter((row) => row.accepted);
  const shown = room === "waiting" ? waiting : library;
  const current = (desk?.recordings ?? []).find((row) => row.session_id === openId) ?? null;
  const startCapture = (fromFile: boolean) => {
    setCaptureFromFile(fromFile);
    setNotice("");
    setScreen("record");
  };

  const showEmpty = !libraryExtra && (!onOpenRealTake || !showRealTakes);

  if (real) return <RealTakeReview locale={locale} reference={real} onBack={() => setReal(null)} onChat={onChat} onApproved={onApproved} />;

  return <div data-moment-desk="" className="flex flex-col gap-4">
    {screen === "list" ? <>
      {navigation}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="inline-flex gap-0.5 rounded-lg bg-muted p-0.5">
          {(["error", "praise"] as const).map((option) => <button key={option} type="button"
            aria-pressed={kind === option} className={cn(action, kind === option
              ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
            onClick={() => setKind(option)}>{say(locale, option === "error" ? "errors" : "praises")}</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" data-record-moment="" className={primaryAction} onClick={() => startCapture(false)}>
            <Plus className="size-4 shrink-0" aria-hidden />
            {say(locale, "record")}
          </button>
          <button type="button" className={quietAction} onClick={() => startCapture(true)}>
            <Upload className="size-4 shrink-0" aria-hidden />
            {say(locale, "import")}
          </button>
        </div>
      </div>
      {showRealTakes ? <RealTakeList key={room} locale={locale} room={room} onOpen={onOpenRealTake ?? setReal} /> : null}
      {libraryExtra}
      {!desk && !notice ? <p role="status" className="m-0 py-6 text-sm text-muted-foreground">{say(locale, "loading")}</p> : null}
      {desk && (shown.length ? <div className="divide-y divide-border border-y border-border">
        {shown.map((row) => <MomentRow key={row.session_id} locale={locale} row={row} library={room === "library"}
          onOpen={() => { setOpenId(row.session_id); setScreen("moment"); }}
          onMeasured={refresh} onRemoved={refresh} />)}
      </div> : showEmpty && <p className="m-0 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        {say(locale, room === "waiting" ? "empty" : "emptyLib")}
      </p>)}
    </> : null}
    {screen === "record" ? <RecordMoment locale={locale} kind={kind} fromFile={captureFromFile} onBack={() => setScreen("list")}
      onSaved={showSaved} /> : null}
    {screen === "moment" && current ? <MomentPage locale={locale} row={current}
      afterRow={(desk?.recordings ?? []).find((item) =>
        item.role === "correct" && item.pair_of === current.session_id && item.status === "ready" && item.src) ?? null}
      onBack={() => { setScreen("list"); refresh(); }}
      onBetter={(row) => setDesk((saved) => keepLatest(saved, row))} /> : null}
    {notice ? <Bubble role="alert">{notice}</Bubble> : null}
  </div>;
}

function MomentRow({ locale, row, library, onOpen, onMeasured, onRemoved }: {
  locale: string; row: Row; library: boolean; onOpen: () => void; onMeasured: () => void; onRemoved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const ready = row.status === "ready";
  const progress = ready ? (row.vv ? "on" : "off") : row.status === "failed" ? "failed" : "writing";
  const act = async (action: string) => {
    setBusy(true);
    try {
      await patternRequest(`${ACTED}/${row.session_id}/moment`, "POST", { action, snippet_id: row.snippet_id });
      if (action === "measure") onMeasured();
      if (action === "remove") onRemoved();
    } finally { setBusy(false); }
  };
  return <div data-moment-row={row.session_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-3">
    <div className="min-w-0 flex-1 basis-48">
      <p className="m-0 break-words font-semibold">{row.pattern || say(locale, "record")}</p>
      <p className="m-0 mt-1 text-[13px] leading-relaxed text-muted-foreground">
        {`Act it · ${clock(row.duration_ms || 0)} · ${say(locale, "recorded")} · ${say(locale, progress)}${row.accepted ? ` · ${say(locale, "accepted")}` : ""}`}
      </p>
    </div>
    <div className="flex flex-wrap items-center gap-1">
      {ready && !row.vv ? <button type="button" className={quietAction} disabled={busy} onClick={() => void act("measure")}>{say(locale, "measure")}</button> : null}
      {ready && row.vv ? <button type="button" className={quietAction} onClick={onOpen}>
        {say(locale, "open")}<ChevronRight className="size-4" aria-hidden />
      </button> : null}
      {library ? <button type="button" className={quietAction} disabled={busy} onClick={() => void act("remove")}>{say(locale, "remove")}</button> : null}
    </div>
  </div>;
}

function RecordMoment({ locale, kind, fromFile, onBack, onSaved }: {
  locale: string; kind: MomentKind; onBack: () => void;
  fromFile: boolean;
  onSaved: (kind: MomentKind, id: string, row?: Row) => void;
}) {
  const [picked, setPicked] = useState<"error" | "praise">(kind);
  const [name, setName] = useState("");
  const [step, setStep] = useState<"ask" | "name" | "rec" | "wait">("ask");
  const [sent, setSent] = useState("");
  const [notice, setNotice] = useState("");
  return <>
    {step !== "rec" ? <button type="button" className={`${quietAction} self-start`}
      onClick={step === "name" ? () => setStep("ask") : step === "wait" ? () => onSaved(picked, sent) : onBack}>{say(locale, "back")}</button> : null}
    {step === "ask" ? <>
      <h2 className="m-0 text-[20px] font-semibold">{say(locale, "which")}</h2>
      <div className="flex gap-2">
        <button type="button" aria-pressed={picked === "error"} className={choiceBubble(picked === "error")}
          onClick={() => setPicked("error")}>{say(locale, "error")}</button>
        <button type="button" aria-pressed={picked === "praise"} className={choiceBubble(picked === "praise")}
          onClick={() => setPicked("praise")}>{say(locale, "praise")}</button>
      </div>
      <button type="button" className={`${primaryAction} self-start`} onClick={() => setStep("name")}>{say(locale, "next")}</button>
    </> : null}
    {step === "name" ? <>
      <h2 className="m-0 text-[20px] font-semibold">{say(locale, "name")}</h2>
      <input aria-label={say(locale, "name")} maxLength={100} value={name} className={patternInput}
        onChange={(event) => setName(event.target.value)} />
      <button type="button" className={`${primaryAction} self-start`} disabled={!name.trim()}
        onClick={() => setStep("rec")}>{say(locale, "next")}</button>
    </> : null}
    {step === "rec" ? <Capture locale={locale} name={name.trim()} kind={picked} fromFile={fromFile}
      onBack={() => setStep("name")} onSent={(id) => { setSent(id); setStep("wait"); }} /> : null}
    {step === "wait" ? <Wait sessionId={sent}
      onFailed={() => { setNotice(say(locale, "failed")); setStep("rec"); }}
      onReady={(row) => onSaved(picked, sent, row)} /> : null}
    {notice ? <Bubble role="alert">{notice}</Bubble> : null}
  </>;
}

function Capture({ locale, name, kind, fromFile = false, extra, onBack, onSent }: {
  locale: string; name: string; kind: "error" | "praise"; fromFile?: boolean; extra?: Record<string, string>;
  onBack: () => void; onSent: (id: string) => void;
}) {
  const [imported, setImported] = useState<{ audio: File; src: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [micLive, setMicLive] = useState(false);
  const [notice, setNotice] = useState("");
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (imported) URL.revokeObjectURL(imported.src); }, [imported]);

  const keep = async (audio: Blob): Promise<boolean> => {
    setSending(true);
    setNotice("");
    const form = new FormData();
    form.append("audio_file", audio, fileName(audio));
    form.append("state", "tense");
    form.append("pattern", name);
    form.append("language", locale === "pl" ? "pl" : "en");
    form.append("kind", kind);
    for (const [key, value] of Object.entries(extra ?? {})) form.append(key, value);
    try {
      const result = await bffFetch(ACTED, { method: "POST", body: form, timeoutMs: 55_000 });
      const id = result.kind === "response" && result.ok ? (result.body as { session_id?: string } | null)?.session_id : null;
      if (id) { onSent(id); return true; }
      const body = result.kind === "response" ? result.body as { error?: string } | null : null;
      setNotice(body?.error || say(locale, "failed"));
      return false;
    } finally { setSending(false); }
  };

  const voice = useComposerVoice({
    maxSeconds: MAX_SECONDS, held: sending, onSend: keep,
    onStream: () => {
      setMicLive(true);
      setImported(null);
      setNotice("");
      return () => setMicLive(false);
    },
  });
  const recording = voice.recording && (micLive ? voice.recording : {
    ...voice.recording, center: <span role="status">{say(locale, "openingMic")}</span>,
  });
  const recorded = voice.voiceDraft;
  const draft = recorded ? {
    ...recorded,
    discard: () => { recorded.discard(); setNotice(""); },
  } : imported ? {
    preview: <audio controls preload="metadata" src={imported.src} className="h-10 w-40 sm:w-52" />,
    send: () => keep(imported.audio),
    discard: () => { setImported(null); setNotice(""); },
  } : undefined;
  const error = voice.error || notice;
  const status = recording && micLive ? say(locale, "started") : !recording && voice.voiceDraft ? say(locale, "finished") : "";
  return <div className="flex min-w-0 flex-col gap-4" data-moment-capture="">
    {!recording ? <button type="button" className={`${quietAction} self-start`}
      disabled={sending} onClick={onBack}>{say(locale, "back")}</button> : null}
    <div>
      <h2 className="m-0 text-xl font-semibold tracking-tight">{say(locale, fromFile ? "import" : "record")}</h2>
      <p className="m-0 mt-1 break-words text-sm text-muted-foreground">{name}</p>
    </div>
    <div className="sticky bottom-0 z-10 min-w-0 bg-background py-2">
      <ChatComposer voiceRequired mic={fromFile ? undefined : voice.mic} recording={recording} voiceDraft={draft} busy={sending}
        sendLabel={say(locale, "keep")} formAttrs={{ "data-training-recorder": "" }}
        files={recording ? undefined : [{ label: say(locale, "import"), open: () => file.current?.click() }]}
        above={<p role="status" className="m-0 px-1 pb-1 text-sm text-muted-foreground">{status}</p>}
        status={error ? <p role="alert" className="m-0 px-1 pb-1 text-sm text-destructive">{error}</p> : undefined} />
    </div>
    <input ref={file} type="file" accept="audio/*" hidden onChange={(event) => {
      const picked = event.target.files?.[0];
      event.target.value = "";
      if (!picked || recording || sending) return;
      voice.voiceDraft?.discard();
      setNotice("");
      setImported({ audio: picked, src: URL.createObjectURL(picked) });
    }} />
  </div>;
}

/** This one recording. A check that cannot get through says so, and Try again asks again (N719). */
function Wait({ sessionId, onReady, onFailed }: {
  sessionId: string; onReady: (row: Row) => void; onFailed: () => void;
}) {
  const locale = useUiLocale();
  const ready = useRef(onReady);
  const fail = useRef(onFailed);
  ready.current = onReady;
  fail.current = onFailed;
  const [stuck, setStuck] = useState(0);
  const [line, setLine] = useState("");
  useEffect(() => {
    let stopped = false;
    let tries = 0;
    let misses = 0;
    let timer: ReturnType<typeof setTimeout>;
    const giveUp = () => { if (!stopped) setLine(say(locale, "stuck")); };
    const look = async () => {
      tries += 1;
      const status = await actedStatus(sessionId);
      if (stopped) return;
      if (!status) {
        misses += 1;
        if (misses >= 4 || tries > 240) { giveUp(); return; }
        timer = setTimeout(() => void look(), 3000);
        return;
      }
      misses = 0;
      const empty = status.status === "ready" && !status.clips?.length;
      if (status.status === "failed" || empty) { fail.current(); return; }
      if (status.status === "ready") { ready.current(status); return; }
      if (tries > 240) { giveUp(); return; }
      timer = setTimeout(() => void look(), 3000);
    };
    void look();
    return () => { stopped = true; clearTimeout(timer); };
  }, [sessionId, stuck, locale]);
  if (line) return <>
    <Bubble role="alert">{line}</Bubble>
    <button type="button" data-act-retry="" className={`${choiceBubble(true)} self-start`}
      onClick={() => { setLine(""); setStuck((n) => n + 1); }}>{say(locale, "retry")}</button>
  </>;
  return <Bubble role="status">{say(locale, "writing")}</Bubble>;
}

function MomentPage({ locale, row, afterRow, onBack, onBetter }: {
  locale: string; row: Row; afterRow: Row | null; onBack: () => void; onBetter: (row: Row) => void;
}) {
  const [made, setMade] = useState<After | null>(null);
  const [played, setPlayed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState("");
  const [direction, setDirection] = useState("");
  const [notice, setNotice] = useState("");
  const [better, setBetter] = useState(false);
  const [betterId, setBetterId] = useState<string | null>(null);
  const ask = async (extra: Record<string, unknown> = {}) => {
    setBusy(true); setNotice("");
    try {
      const got = await patternRequest<After>(`${ACTED}/${row.session_id}/moment`, "POST", {
        action: "after", snippet_id: row.snippet_id, ...extra,
      });
      setMade(got); setPlayed(false);
      if (!got.saved && got.guided !== "direction") {
        setNotice(got.guided === "default" ? say(locale, "noPair") : got.check?.moved ? say(locale, "moved") : say(locale, "still"));
      }
    } catch (caught) {
      setNotice(caught instanceof Error && caught.message ? caught.message : say(locale, "still"));
    } finally { setBusy(false); }
  };
  // The first after is built once for this moment. ask is recreated each render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void ask({ use_saved: true }); }, [row.session_id]);
  const accept = async () => {
    if (!played || !made?.receipt || busy) return;
    const { snippet_id, line, audio, receipt } = made;
    setBusy(true); setNotice("");
    try {
      await patternRequest(`${ACTED}/${row.session_id}/moment`, "POST", {
        action: "accept", played: true, preview: { snippet_id, line, audio, receipt },
      });
      onBack();
    } catch (caught) {
      setNotice(caught instanceof Error && caught.message ? caught.message : say(locale, "failed"));
      setBusy(false);
    }
  };
  if (betterId) return <Wait sessionId={betterId}
    onReady={(correction) => { onBetter(correction); setBetterId(null); }}
    onFailed={() => { setBetterId(null); setNotice(say(locale, "failed")); }} />;
  if (better) return <Capture locale={locale} name={row.pattern} kind={row.kind === "praise" ? "praise" : "error"}
    extra={{ role: "correct", pair_of: row.session_id }} onBack={() => setBetter(false)}
    onSent={(id) => { setBetter(false); setBetterId(id); }} />;
  return <div data-moment-page="" className="flex flex-col gap-3">
    <button type="button" className="self-start text-[15px] underline" onClick={onBack}>{say(locale, "back")}</button>
    <h2 className="m-0 text-[20px] font-semibold">{say(locale, "before")}</h2>
    {row.src ? <audio controls src={row.src} className="w-full" /> : null}
    {row.words ? <p className="m-0 text-[15px]">{row.words}</p> : null}
    <h2 className="m-0 text-[20px] font-semibold">{say(locale, "after")}</h2>
    {made?.line ? <p className="m-0 text-[15px]">{made.line}</p> : null}
    {made?.audio ? <audio data-right-audio="" controls src={`data:audio/wav;base64,${made.audio}`}
      className="w-full" onEnded={() => setPlayed(true)} /> : null}
    {afterRow?.src ? <>
      <h2 className="m-0 text-[20px] font-semibold">{say(locale, "betterTake")}</h2>
      {afterRow.words ? <p className="m-0 text-[15px]">{afterRow.words}</p> : null}
      <audio controls src={afterRow.src} className="w-full" />
    </> : null}
    {notice ? <Bubble role="status">{notice}</Bubble> : null}
    {!played && made?.receipt ? <p className="m-0 text-[14px] text-muted-foreground">{say(locale, "playFirst")}</p> : null}
    {made?.receipt ? <button type="button" className={`${choiceBubble(true)} self-start`} disabled={!played || busy}
      onClick={() => void accept()}>{say(locale, "accept")}</button> : null}
    <button type="button" className={`${choiceBubble(false)} self-start`} disabled={busy}
      onClick={() => setBetter(true)}>{say(locale, "better")}</button>
    <input aria-label={say(locale, "rewrite")} placeholder={say(locale, "rewrite")} value={line} className={patternInput}
      onChange={(event) => setLine(event.target.value)} />
    <button type="button" className={`${choiceBubble(false)} self-start`} disabled={busy || !line.trim()}
      onClick={() => void ask({ line: line.trim() })}>{say(locale, "rewrite")}</button>
    <input aria-label={say(locale, "tell")} placeholder={say(locale, "tell")} maxLength={500} value={direction} className={patternInput}
      onChange={(event) => setDirection(event.target.value)} />
    <button type="button" className={`${choiceBubble(false)} self-start`} disabled={busy || !direction.trim()}
      onClick={() => void ask({ direction: direction.trim() })}>{say(locale, "tell")}</button>
  </div>;
}
