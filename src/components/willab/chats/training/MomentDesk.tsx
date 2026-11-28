"use client";

import { useEffect, useRef, useState } from "react";
import { bffFetch } from "@/lib/api/bffFetch";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import RecordingBar from "../../RecordingBar";
import { fileName, useRecorder } from "./ShapeFix";
import { Bubble, choiceBubble } from "./ui";
import { patternInput, patternRequest, speakingPatternPath } from "./speakingPatterns";

/* The admin place that replaces Act it and the Corpus tab (N722).
   Waiting room, record a moment, the before and after, and the library.
   The recording still goes through the acted import. The after is the
   same Praat-guided rewrite. Nothing here is a new pipeline. */

type Clip = { snippet_id: string; words: string; duration_ms: number; src: string | null; vv?: unknown };
type Row = {
  session_id: string; pattern: string; role?: string; kind?: string; status: string;
  snippet_id?: string | null; pair_of?: string | null; accepted?: boolean; vv?: boolean;
  duration_ms?: number; words?: string; src?: string | null; clips: Clip[];
};
type Desk = { recordings: Row[]; names: string[] };
type After = { line?: string; audio?: string | null; reason?: string | null; guided?: string | null; check?: { moved?: boolean } };

const ACTED = `${speakingPatternPath}/acted`;
const MAX_SECONDS = 180;

const COPY = {
  waiting: ["Waiting room", "Poczekalnia"],
  library: ["Library", "Biblioteka"],
  errors: ["Errors", "Błędy"],
  praises: ["Praises", "Pochwały"],
  record: ["Record a moment", "Nagraj moment"],
  which: ["Error or praise?", "Błąd czy pochwała?"],
  error: ["Error", "Błąd"],
  praise: ["Praise", "Pochwała"],
  name: ["Name it yourself", "Nazwij to sam"],
  rec: ["Record", "Nagraj"],
  import: ["Import audio", "Wgraj nagranie"],
  keep: ["Keep", "Zatrzymaj"],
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
  writing: ["Writing out your words…", "Spisuję Twoje słowa…"],
  failed: ["Couldn’t write out that recording. Record it again.", "Nie udało się spisać tego nagrania. Nagraj jeszcze raz."],
  stuck: ["Couldn’t finish writing out that recording.", "Nie udało się spisać tego nagrania."],
  retry: ["Try again", "Spróbuj ponownie"],
} as const;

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

export default function MomentDesk() {
  const locale = useUiLocale();
  const [desk, setDesk] = useState<Desk | null>(null);
  const [room, setRoom] = useState<"waiting" | "library">("waiting");
  const [kind, setKind] = useState<"error" | "praise">("error");
  const [screen, setScreen] = useState<"list" | "record" | "moment">("list");
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const refresh = () => void loadDesk().then(setDesk).catch(() => setNotice(say(locale, "failed")));
  useEffect(() => {
    let live = true;
    void loadDesk().then((got) => { if (live) setDesk(got); }).catch(() => { if (live) setNotice(say(locale, "failed")); });
    return () => { live = false; };
  }, [locale]);

  const rows = (desk?.recordings ?? []).filter((row) => (row.role ?? "error") !== "correct" && (row.kind ?? "error") === kind);
  const waiting = rows.filter((row) => !row.accepted);
  const library = rows.filter((row) => row.accepted);
  const shown = room === "waiting" ? waiting : library;
  const current = (desk?.recordings ?? []).find((row) => row.session_id === openId) ?? null;

  return <div data-moment-desk="" className="flex flex-col gap-4">
    {screen === "list" ? <>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={room === "waiting"} className={choiceBubble(room === "waiting")}
          onClick={() => setRoom("waiting")}>{say(locale, "waiting")}</button>
        <button type="button" aria-pressed={room === "library"} className={choiceBubble(room === "library")}
          onClick={() => setRoom("library")}>{say(locale, "library")}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={kind === "error"} className={choiceBubble(kind === "error")}
          onClick={() => setKind("error")}>{say(locale, "errors")}</button>
        <button type="button" aria-pressed={kind === "praise"} className={choiceBubble(kind === "praise")}
          onClick={() => setKind("praise")}>{say(locale, "praises")}</button>
        <button type="button" data-record-moment="" className={`${choiceBubble(true)} ml-auto`}
          onClick={() => { setNotice(""); setScreen("record"); }}>+ {say(locale, "record")}</button>
      </div>
      {shown.length === 0 ? <Bubble>{say(locale, room === "waiting" ? "empty" : "emptyLib")}</Bubble> : null}
      {shown.map((row) => <MomentRow key={row.session_id} locale={locale} row={row} library={room === "library"}
        onOpen={() => { setOpenId(row.session_id); setScreen("moment"); }}
        onMeasured={refresh} onRemoved={refresh} />)}
    </> : null}
    {screen === "record" ? <RecordMoment locale={locale} kind={kind} onBack={() => setScreen("list")}
      onSaved={() => { setScreen("list"); refresh(); }} /> : null}
    {screen === "moment" && current ? <MomentPage locale={locale} row={current}
      afterRow={(desk?.recordings ?? []).find((item) => item.role === "correct" && item.pair_of === current.session_id) ?? null}
      onBack={() => { setScreen("list"); refresh(); }} onChange={refresh} /> : null}
    {notice ? <Bubble role="alert">{notice}</Bubble> : null}
  </div>;
}

function MomentRow({ locale, row, library, onOpen, onMeasured, onRemoved }: {
  locale: string; row: Row; library: boolean; onOpen: () => void; onMeasured: () => void; onRemoved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const act = async (action: string) => {
    setBusy(true);
    try {
      await patternRequest(`${ACTED}/${row.session_id}/moment`, "POST", { action, snippet_id: row.snippet_id });
      if (action === "measure") onMeasured();
      if (action === "remove") onRemoved();
    } finally { setBusy(false); }
  };
  return <div data-moment-row={row.session_id} className="flex flex-col gap-1 border-b border-border py-2">
    <div className="flex items-center justify-between gap-2">
      <span className="font-semibold">{row.pattern || say(locale, "record")}</span>
      <span className="text-[14px] text-muted-foreground">{`Act it · ${clock(row.duration_ms || 0)}`}</span>
    </div>
    <p className="m-0 text-[14px] text-muted-foreground">
      {`${say(locale, "recorded")} · ${row.vv ? say(locale, "on") : say(locale, "off")}${row.accepted ? ` · ${say(locale, "accepted")}` : ""}`}
    </p>
    <div className="flex flex-wrap gap-2">
      {!row.vv ? <button type="button" className={choiceBubble(true)} disabled={busy} onClick={() => void act("measure")}>{say(locale, "measure")}</button> : null}
      {row.vv ? <button type="button" className={choiceBubble(true)} onClick={onOpen}>{say(locale, "open")}</button> : null}
      {library ? <button type="button" className={choiceBubble(false)} disabled={busy} onClick={() => void act("remove")}>{say(locale, "remove")}</button> : null}
    </div>
  </div>;
}

function RecordMoment({ locale, kind, onBack, onSaved }: {
  locale: string; kind: "error" | "praise"; onBack: () => void; onSaved: () => void;
}) {
  const [picked, setPicked] = useState<"error" | "praise">(kind);
  const [name, setName] = useState("");
  const [step, setStep] = useState<"ask" | "name" | "rec" | "wait">("ask");
  const [sent, setSent] = useState("");
  const [notice, setNotice] = useState("");
  return <>
    {step === "ask" ? <>
      <h2 className="m-0 text-[20px] font-semibold">{say(locale, "which")}</h2>
      <div className="flex gap-2">
        <button type="button" aria-pressed={picked === "error"} className={choiceBubble(picked === "error")}
          onClick={() => setPicked("error")}>{say(locale, "error")}</button>
        <button type="button" aria-pressed={picked === "praise"} className={choiceBubble(picked === "praise")}
          onClick={() => setPicked("praise")}>{say(locale, "praise")}</button>
      </div>
      <button type="button" className={`${choiceBubble(true)} self-start`} onClick={() => setStep("name")}>{say(locale, "keep")}</button>
    </> : null}
    {step === "name" ? <>
      <h2 className="m-0 text-[20px] font-semibold">{say(locale, "name")}</h2>
      <input aria-label={say(locale, "name")} maxLength={100} value={name} className={patternInput}
        onChange={(event) => setName(event.target.value)} />
      <button type="button" className={`${choiceBubble(true)} self-start`} disabled={!name.trim()}
        onClick={() => setStep("rec")}>{say(locale, "keep")}</button>
    </> : null}
    {step === "rec" ? <Capture locale={locale} name={name.trim()} kind={picked}
      onBack={() => setStep("name")} onSent={(id) => { setSent(id); setStep("wait"); }} onNotice={setNotice} /> : null}
    {step === "wait" ? <Wait sessionId={sent}
      onFailed={() => { setNotice(say(locale, "failed")); setStep("rec"); }} onReady={onSaved} /> : null}
    <button type="button" className={choiceBubble(false)} onClick={onBack}>{say(locale, "back")}</button>
    {notice ? <Bubble role="alert">{notice}</Bubble> : null}
  </>;
}

function Capture({ locale, name, kind, extra, onBack, onSent, onNotice }: {
  locale: string; name: string; kind: "error" | "praise"; extra?: Record<string, string>;
  onBack: () => void; onSent: (id: string) => void; onNotice: (line: string) => void;
}) {
  const [audio, setAudio] = useState<Blob | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const mic = useRecorder(MAX_SECONDS, (blob) => { setAudio(blob); setHeard(URL.createObjectURL(blob)); });
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (heard) URL.revokeObjectURL(heard); }, [heard]);
  const keep = async () => {
    if (!audio) return;
    setSending(true);
    const form = new FormData();
    form.append("audio_file", audio, fileName(audio));
    form.append("state", "tense");
    form.append("pattern", name);
    form.append("language", locale === "pl" ? "pl" : "en");
    form.append("kind", kind);
    for (const [key, value] of Object.entries(extra ?? {})) form.append(key, value);
    const result = await bffFetch(ACTED, { method: "POST", body: form, timeoutMs: 55_000 });
    setSending(false);
    const id = result.kind === "response" && result.ok ? (result.body as { session_id?: string } | null)?.session_id : null;
    if (id) { onSent(id); return; }
    const body = result.kind === "response" ? result.body as { error?: string } | null : null;
    onNotice(body?.error || say(locale, "failed"));
  };
  return <>
    <h2 className="m-0 text-[20px] font-semibold">{say(locale, "record")}</h2>
    {mic.recording
      ? <RecordingBar elapsedMs={mic.elapsedMs} listening onStop={mic.stop} onTrash={mic.discard} />
      : <div className="flex flex-wrap gap-2">
          <button type="button" data-act-record="" className={choiceBubble(!audio)} disabled={sending}
            onClick={() => void mic.start()}>{say(locale, "rec")}</button>
          <button type="button" className={choiceBubble(false)} disabled={sending}
            onClick={() => file.current?.click()}>{say(locale, "import")}</button>
        </div>}
    <input ref={file} type="file" accept="audio/*" hidden onChange={(event) => {
      const picked = event.target.files?.[0];
      if (!picked) return;
      setAudio(picked); setHeard(URL.createObjectURL(picked));
    }} />
    {heard && !mic.recording ? <audio controls src={heard} className="w-full" /> : null}
    <div className="flex gap-2">
      <button type="button" data-act-keep="" className={choiceBubble(true)} disabled={!audio || sending || mic.recording}
        onClick={() => void keep()}>{say(locale, "keep")}</button>
      <button type="button" className={choiceBubble(false)} onClick={onBack}>{say(locale, "back")}</button>
    </div>
  </>;
}

/** This one recording. A check that cannot get through says so, and Try again asks again (N719). */
function Wait({ sessionId, onReady, onFailed }: {
  sessionId: string; onReady: () => void; onFailed: () => void;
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
      const result = await bffFetch(`${ACTED}/${encodeURIComponent(sessionId)}`, {
        cache: "no-store", timeoutMs: 15_000,
      }).catch(() => null);
      if (stopped) return;
      const status = result && result.kind === "response" && result.ok
        ? result.body as { status?: string; clips?: unknown[] } : null;
      if (!status) {
        misses += 1;
        if (misses >= 4 || tries > 240) { giveUp(); return; }
        timer = window.setTimeout(() => void look(), 3000);
        return;
      }
      misses = 0;
      const empty = status.status === "ready" && !status.clips?.length;
      if (status.status === "failed" || empty) { fail.current(); return; }
      if (status.status === "ready") { ready.current(); return; }
      if (tries > 240) { giveUp(); return; }
      timer = window.setTimeout(() => void look(), 3000);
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

function MomentPage({ locale, row, afterRow, onBack, onChange }: {
  locale: string; row: Row; afterRow: Row | null; onBack: () => void; onChange: () => void;
}) {
  const [made, setMade] = useState<After | null>(null);
  const [played, setPlayed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState("");
  const [direction, setDirection] = useState("");
  const [notice, setNotice] = useState("");
  const [better, setBetter] = useState(false);
  const ask = async (extra: Record<string, unknown> = {}) => {
    setBusy(true); setNotice("");
    try {
      const got = await patternRequest<After>(`${ACTED}/${row.session_id}/moment`, "POST", {
        action: "after", snippet_id: row.snippet_id, ...extra,
      });
      setMade(got); setPlayed(false);
      setNotice(got.guided === "default" ? say(locale, "noPair") : got.check?.moved ? say(locale, "moved") : say(locale, "still"));
    } catch (caught) {
      setNotice(caught instanceof Error && caught.message ? caught.message : say(locale, "still"));
    } finally { setBusy(false); }
  };
  // The first after is built once for this moment. ask is recreated each render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void ask(); }, [row.session_id]);
  const accept = async () => {
    await patternRequest(`${ACTED}/${row.session_id}/moment`, "POST", { action: "accept", played: true });
    onBack();
  };
  const src = made?.audio ? `data:audio/wav;base64,${made.audio}` : afterRow?.src || null;
  return <div data-moment-page="" className="flex flex-col gap-3">
    <button type="button" className="self-start text-[15px] underline" onClick={onBack}>{say(locale, "back")}</button>
    <h2 className="m-0 text-[20px] font-semibold">{say(locale, "before")}</h2>
    {row.src ? <audio controls src={row.src} className="w-full" /> : null}
    {row.words ? <p className="m-0 text-[15px]">{row.words}</p> : null}
    <h2 className="m-0 text-[20px] font-semibold">{say(locale, "after")}</h2>
    {made?.line ? <p className="m-0 text-[15px]">{made.line}</p> : null}
    {src ? <audio data-right-audio="" controls src={src} className="w-full" onEnded={() => setPlayed(true)} /> : null}
    {notice ? <Bubble role="status">{notice}</Bubble> : null}
    {!played ? <p className="m-0 text-[14px] text-muted-foreground">{say(locale, "playFirst")}</p> : null}
    <button type="button" className={`${choiceBubble(true)} self-start`} disabled={!played || busy} onClick={() => void accept()}>{say(locale, "accept")}</button>
    {better ? <Capture locale={locale} name={row.pattern} kind={(row.kind as "error" | "praise") || "error"}
      extra={{ role: "correct", pair_of: row.session_id }} onBack={() => setBetter(false)}
      onSent={() => { setBetter(false); onChange(); void ask(); }} onNotice={setNotice} /> : null}
    <button type="button" className={`${choiceBubble(false)} self-start`} disabled={busy}
      onClick={() => setBetter(true)}>{say(locale, "better")}</button>
    <input aria-label={say(locale, "rewrite")} placeholder={say(locale, "rewrite")} value={line} className={patternInput}
      onChange={(event) => setLine(event.target.value)} />
    <button type="button" className={`${choiceBubble(false)} self-start`} disabled={busy || !line.trim()}
      onClick={() => void ask({ line: line.trim() })}>{say(locale, "rewrite")}</button>
    <input aria-label={say(locale, "tell")} placeholder={say(locale, "tell")} value={direction} className={patternInput}
      onChange={(event) => setDirection(event.target.value)} />
    <button type="button" className={`${choiceBubble(false)} self-start`} disabled={busy || !direction.trim()}
      onClick={() => void ask({ direction: direction.trim() })}>{say(locale, "tell")}</button>
    <button type="button" className="self-start text-[15px] underline" onClick={onChange}>{say(locale, "measure")}</button>
  </div>;
}
