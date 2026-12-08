"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import RecordingBar from "@/components/willab/RecordingBar";
import FeedforwardBlindReview, {
  feedforwardIssue, guidanceName, providerName, type Clip, type Guidance, type Judgment, type Provider, type Revealed,
} from "./FeedforwardBlindReview";
import { encodeRecording, ExamplePlayer, type Example, type Exercise } from "./InterventionExercise";
import { useRecorder } from "./ShapeFix";
import { patternInput, patternRequest } from "./speakingPatterns";
import { choiceBubble } from "./ui";

type Prepared = { run: string; direction: string; count: number };
type Batch = Prepared & { clips: Clip[] };
type NamedClip = Clip & { provider: Provider; guidance: Guidance; direction: string };
type Directions = Record<Provider | "shared", string>;
type Operation = Provider | "comparison" | "recording";
type Say = (en: string, pl: string) => string;
const providers: Provider[] = ["voxtral", "elevenlabs"];
const section = "grid min-w-0 gap-2.5 border-t border-border pt-4";
const secondary = "min-h-10 px-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:underline disabled:opacity-50";

function DirectionInput({ label, value, onChange, disabled }: {
  label: string; value: string; onChange: (value: string) => void; disabled: boolean;
}) {
  return <textarea aria-label={label} className={`${patternInput} w-full min-w-0 resize-y rounded-xl p-2.5`}
    rows={2} maxLength={500} disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} />;
}

function Preview({ clip, label, say, disabled, onUse }: {
  clip: NamedClip; label: string; say: Say; disabled: boolean; onUse: (media: Example) => void;
}) {
  const media = clip.media;
  if (!media) {
    return <p role="status" className="m-0 text-sm text-muted-foreground">{feedforwardIssue(clip.error, say)}</p>;
  }
  return <div className="grid min-w-0 gap-1.5">
    <ExamplePlayer example={media} title={label} />
    {media.receipt && <button type="button" className={`${secondary} justify-self-start`} disabled={disabled} onClick={() => onUse(media)}>
      {say("Use as feedforward", "Użyj jako przykładu")}
    </button>}
  </div>;
}

type ExperimentProps = {
  active: boolean; locale: string; path: string; reviewId: string; original: ReactNode; exercise: Exercise;
  savedVersion?: number; voxtral: boolean; disabled: boolean; onBusy: (busy: boolean) => void;
  onBlind: (blind: boolean) => void; onExample: (media: Example) => void; initialExample?: Example;
};

function ProviderPreview({ provider, direction, clip, saved, canGenerate, locked, disabled, working, failure, say, onChange, onGenerate, onUse }: {
  provider: Provider; direction: string; clip?: NamedClip; saved?: Example; canGenerate: boolean; locked: boolean;
  disabled: boolean; working: boolean; failure?: string; say: Say;
  onChange: (value: string) => void; onGenerate: () => void; onUse: (example: Example) => void;
}) {
  const name = providerName(provider);
  const voxtral = provider === "voxtral";
  return <section className={section} aria-label={name}>
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h4 className="m-0 text-base font-semibold">{name}</h4>
      <span className="text-xs text-muted-foreground">{voxtral ? say("Automatic", "Automatycznie") : say("On demand", "Na żądanie")}</span>
    </div>
    <label className="grid gap-1 text-sm font-medium">{say("Delivery instructions", "Instrukcje wykonania")}
      <DirectionInput label={say(`${name} delivery instructions`, `Instrukcje dla ${name}`)}
        value={direction} disabled={disabled} onChange={onChange} />
    </label>
    {clip ? <Preview clip={clip} label={say(`Play ${name} feedforward`, `Odtwórz przykład ${name}`)}
      say={say} disabled={locked} onUse={onUse} />
      : saved && <ExamplePlayer example={saved} title={say("Saved Voxtral example", "Zapisany przykład Voxtral")} />}
    {clip?.media && clip.direction !== direction.trim() &&
      <p className="m-0 text-xs text-muted-foreground">{say("Audio uses the previous direction.", "Nagranie używa poprzedniej wskazówki.")}</p>}
    {working && <p role="status" className="m-0 text-sm text-muted-foreground">{direction.trim()
      ? say("Preparing audio…", "Przygotowuję nagranie…")
      : say("Drafting delivery instructions…", "Przygotowuję instrukcje wykonania…")}</p>}
    {failure && <p role="alert" className="m-0 text-sm">{failure}</p>}
    {!canGenerate && <p className="m-0 text-sm text-muted-foreground">
      {say("Choose a fragment within one original Chat passage for Voxtral.", "Dla Voxtral wybierz fragment jednej oryginalnej wypowiedzi z czatu.")}
    </p>}
    <button type="button" className={`${choiceBubble(false)} justify-self-start`}
      disabled={locked || !canGenerate} onClick={onGenerate}>
      {voxtral ? clip || saved ? say("Regenerate audio", "Wygeneruj nagranie ponownie") : say("Generate with Voxtral", "Wygeneruj przez Voxtral")
        : say("Generate with ElevenLabs", "Wygeneruj przez ElevenLabs")}
    </button>
  </section>;
}

function BlindComparisonActions({ ready, hasResults, disabled, say, onListen, onRun }: {
  ready: boolean; hasResults: boolean; disabled: boolean; say: Say; onListen: () => void; onRun: () => void;
}) {
  return <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/40 p-3">
    <div>
      <p className="m-0 text-sm font-semibold">{say("Blind comparison", "Porównanie w ciemno")}</p>
      {!ready && <p className="m-0 text-xs text-muted-foreground">{say("Add instructions and record the selected words to run all six.",
        "Dodaj instrukcje i nagraj zaznaczone słowa, aby uruchomić wszystkie sześć.")}</p>}
    </div>
    <div className="flex flex-wrap gap-2">
      {hasResults && <button type="button" className={choiceBubble(false)} disabled={disabled}
        onClick={onListen}>{say("Listen blind", "Słuchaj w ciemno")}</button>}
      <button type="button" className={choiceBubble(true)} disabled={disabled || !ready}
        onClick={onRun}>{say("Run all six", "Wygeneruj wszystkie sześć")}</button>
    </div>
  </div>;
}

function useFeedforwardExperiment({
  active, locale, path, reviewId, exercise, savedVersion, voxtral, disabled, onBusy, onBlind, onExample,
}: ExperimentProps) {
  const say: Say = (en, pl) => locale === "pl" ? pl : en;
  const [directions, setDirections] = useState<Directions>({ voxtral: "", elevenlabs: "", shared: "" });
  const [selection, setSelection] = useState<Provider[]>(["voxtral"]);
  const [useWritten, setUseWritten] = useState(false);
  const [useDemo, setUseDemo] = useState(false);
  const [demo, setDemo] = useState<Example>();
  const [saved, setSaved] = useState<Example>();
  const [quick, setQuick] = useState<Partial<Record<Provider, NamedClip>>>({});
  const [selected, setSelected] = useState<NamedClip[]>([]);
  const [batch, setBatch] = useState<Batch>();
  const [showBlind, setShowBlind] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>();
  const [operation, setOperation] = useState<Operation>();
  const [failures, setFailures] = useState<Partial<Record<Operation, string>>>({});
  const running = useRef(false);
  const initialized = useRef(false);
  const mounted = useRef(false);

  const api = <T,>(values: Record<string, unknown>) =>
    patternRequest<T>(path, "POST", { ...values, guided: true, review_id: reviewId }, 88_000);
  const readyForAll = Boolean(directions.shared.trim() && demo);
  const guidance: Guidance | undefined = useWritten ? (useDemo ? "both" : "written") : useDemo ? "recording" : undefined;
  const readyForSelected = Boolean(guidance && selection.length && (!useWritten || directions.shared.trim()) && (!useDemo || demo));
  const mic = useRecorder(15, (blob) => void capture(blob));
  const localBusy = Boolean(operation) || mic.recording || mic.requesting;
  const locked = disabled || localBusy;
  useEffect(() => onBusy(localBusy), [localBusy, onBusy]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; onBusy(false); onBlind(false); };
  }, [onBusy, onBlind]);

  function openBlind(value: boolean) {
    setShowBlind(value);
    onBlind(value);
  }

  function changeDirection(field: keyof Directions, value: string) {
    setDirections((prior) => ({ ...prior, [field]: value }));
  }

  function report(area: Operation, message: string) {
    setFailures((prior) => ({ ...prior, [area]: message }));
  }

  async function perform(area: Operation, task: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setOperation(area);
    report(area, "");
    try {
      await task();
    } catch (error) {
      if (mounted.current) report(area, error instanceof Error ? error.message : feedforwardIssue(undefined, say));
    } finally {
      running.current = false;
      if (mounted.current) { setOperation(undefined); setProgress(undefined); }
    }
  }

  function prepare(options: Record<string, unknown>, recording?: Example) {
    return api<Prepared>({ action: "prepare_feedforward", locale, ...options, ...(recording && { demo: recording }) });
  }

  async function renderClips(prepared: Prepared, recording?: Example) {
    const clips: Clip[] = [];
    for (let index = 0; index < prepared.count; index++) {
      if (!mounted.current) break;
      setProgress({ done: index, total: prepared.count });
      try {
        clips.push(await api<Clip>({ action: "render_feedforward", run: prepared.run, index, ...(recording && { demo: recording }) }));
      } catch (error) {
        clips.push({ error: error instanceof Error ? error.message : "NO_RESPONSE" });
      }
    }
    return clips;
  }

  async function generateWritten(provider: Provider, initial = false) {
    const direction = initial ? "" : directions[provider].trim();
    const prepared = await prepare({ providers: [provider], guidance: "written", automatic: !direction, direction });
    if (!mounted.current) return;
    if (!direction) {
      setDirections((prior) => ({
        voxtral: prior.voxtral || prepared.direction,
        elevenlabs: prior.elevenlabs || prepared.direction,
        shared: prior.shared || prepared.direction,
      }));
    }
    // The draft is useful in ElevenLabs and the comparison even when the
    // selected Chat fragment cannot be rendered by Voxtral.
    if (provider === "voxtral" && !voxtral) return;
    const [clip] = await renderClips(prepared);
    if (!mounted.current || !clip) return;
    if (!clip.media) {
      report(provider, feedforwardIssue(clip.error, say));
      return;
    }
    setQuick((prior) => ({ ...prior, [provider]: { ...clip, direction: prepared.direction, provider, guidance: "written" } }));
    if (initial && !savedVersion && clip.media.receipt) onExample(clip.media);
  }

  useEffect(() => {
    if (!active || disabled || initialized.current) return;
    initialized.current = true;
    void perform("voxtral", async () => {
      if (savedVersion) {
        try {
          const media = await api<Example>({ action: "read_example", version: savedVersion });
          if (!mounted.current) return;
          setSaved(media);
          const recording = media.coach_demo ?? (media.source === "coach_recording" ? media : undefined);
          if (recording) { setDemo(recording); setUseDemo(true); }
        } catch {
          if (mounted.current) report("recording", say("The saved example could not be loaded.", "Nie udało się wczytać zapisanego przykładu."));
        }
      }
      if (mounted.current) await generateWritten("voxtral", true);
    });
    // Each exact review has one automatic draft and first preview.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, disabled, savedVersion, voxtral]);

  async function capture(blob: Blob) {
    await perform("recording", async () => {
      const media = await api<Example>({ action: "preview_example", exercise, example: await encodeRecording(blob) });
      if (mounted.current) { setDemo(media); setUseDemo(true); }
    });
  }

  async function generateSelected() {
    if (!readyForSelected || !guidance) return;
    const request = { providers: [...selection], guidance, direction: useWritten ? directions.shared.trim() : "" };
    const recording = guidance === "written" ? undefined : demo;
    await perform("comparison", async () => {
      const prepared = await prepare(request, recording);
      const clips = await renderClips(prepared, recording);
      if (mounted.current) setSelected(clips.map((clip, index) => ({
        ...clip, provider: request.providers[index], guidance: request.guidance, direction: prepared.direction,
      })));
    });
  }

  async function runAll() {
    if (!readyForAll) return;
    const direction = directions.shared.trim();
    const recording = demo;
    await perform("comparison", async () => {
      const prepared = await prepare({ blind: true, direction }, recording);
      const clips = await renderClips(prepared, recording);
      if (mounted.current && clips.length === prepared.count && prepared.count === 6) {
        setBatch({ ...prepared, clips });
        openBlind(true);
      }
    });
  }

  const toggleProvider = (provider: Provider, checked: boolean) => setSelection((prior) =>
    providers.filter((option) => option === provider ? checked : prior.includes(option)));

  return {
    say, locked, directions, selection, useWritten, setUseWritten, useDemo, setUseDemo, demo, saved, quick, selected,
    batch, showBlind, progress, operation, failures, readyForAll, readyForSelected, mic, api,
    openBlind, changeDirection, toggleProvider, generateWritten, generateSelected, runAll, perform,
  };
}

export default function FeedforwardExperiment(props: ExperimentProps) {
  const { active, original, voxtral, disabled, onExample, initialExample } = props;
  const {
    say, locked, directions, selection, useWritten, setUseWritten, useDemo, setUseDemo, demo, saved, quick, selected,
    batch, showBlind, progress, operation, failures, readyForAll, readyForSelected, mic, api,
    openBlind, changeDirection, toggleProvider, generateWritten, generateSelected, runAll, perform,
  } = useFeedforwardExperiment(props);
  const initial = quick.voxtral ? undefined : (saved?.source === "voxtral_fragment" ? saved : initialExample);

  return <div hidden={!active} className={active ? "min-w-0" : undefined} onPlayCapture={(event) => {
    if (!(event.target instanceof HTMLMediaElement)) return;
    for (const player of event.currentTarget.querySelectorAll("audio")) {
      if (player !== event.target && !player.paused) player.pause();
    }
  }}>
    {!showBlind && <section className="grid min-w-0 gap-4" aria-label={say("Demonstration", "Demonstracja")}>
      <h3 className="m-0 text-xl font-semibold tracking-tight">{say("Demonstration", "Demonstracja")}</h3>
      <div className="grid gap-1.5">
        <p className="m-0 text-sm font-medium">{say("Original recording · From Chat", "Oryginalne nagranie · Z czatu")}</p>
        {original}
      </div>

      {providers.map((provider) => <ProviderPreview key={provider} provider={provider} direction={directions[provider]}
        clip={quick[provider]} saved={provider === "voxtral" ? initial : undefined}
        canGenerate={provider !== "voxtral" || voxtral} locked={locked} disabled={disabled}
        working={operation === provider} failure={failures[provider]} say={say} onUse={onExample}
        onChange={(value) => changeDirection(provider, value)} onGenerate={() => void perform(provider, () => generateWritten(provider))} />)}

      <section className={section} aria-label={say("Coach-guided comparison", "Porównanie według wskazówek trenera")}>
        <h4 className="m-0 text-base font-semibold">{say("Coach-guided comparison", "Porównanie według wskazówek trenera")}</h4>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="m-0 font-medium">{say("Written instructions", "Instrukcje pisemne")}</p>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" role="switch" aria-label={say("Use written instructions", "Użyj instrukcji pisemnych")}
              checked={useWritten} disabled={locked} onChange={(event) => setUseWritten(event.target.checked)} />
            {useWritten ? say("On", "Wł.") : say("Off", "Wył.")}
          </label>
        </div>
        <DirectionInput label={say("Comparison delivery instructions", "Instrukcje wykonania do porównania")} value={directions.shared}
          disabled={disabled} onChange={(value) => changeDirection("shared", value)} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="m-0 font-medium">{say("Coach demonstration", "Demonstracja trenera")}</p>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" role="switch" aria-label={say("Use coach demonstration", "Użyj demonstracji trenera")}
              checked={useDemo} disabled={locked || !demo} onChange={(event) => setUseDemo(event.target.checked)} />
            {useDemo ? say("On", "Wł.") : say("Off", "Wył.")}
          </label>
        </div>
        {demo && <ExamplePlayer example={demo} title={say("Play coach recording", "Odtwórz nagranie trenera")} />}
        {saved && saved !== demo && saved !== initial && <ExamplePlayer example={saved} title={say("Saved example", "Zapisany przykład")} />}
        <div className="flex flex-wrap gap-2">
          {mic.recording ? <RecordingBar elapsedMs={mic.elapsedMs} onStop={mic.stop} onTrash={mic.discard} />
            : <button type="button" className={choiceBubble(false)} disabled={locked} onClick={() => void mic.start()}>
              {demo ? say("Record again", "Nagraj ponownie") : say("Record demonstration", "Nagraj demonstrację")}
            </button>}
        </div>
        {(failures.recording || mic.denied) && <p role="alert" className="m-0 text-sm">{failures.recording ||
          say("Couldn’t open the microphone.", "Nie udało się włączyć mikrofonu.")}</p>}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-1 text-sm font-medium">{say("Generate with", "Generuj za pomocą")}</legend>
            <div className="flex flex-wrap gap-3 text-sm">
              {providers.map((provider) => <label className="flex items-center gap-1.5" key={provider}>
                <input type="checkbox" checked={selection.includes(provider)} disabled={locked}
                  onChange={(event) => toggleProvider(provider, event.target.checked)} />
                {providerName(provider)}
              </label>)}
            </div>
          </fieldset>
          <button type="button" className={choiceBubble(false)} disabled={locked || !readyForSelected}
            onClick={() => void generateSelected()}>{say("Generate selected", "Generuj wybrane")}</button>
        </div>
        {selected.map((clip) => <div key={clip.provider} className="grid gap-1 rounded-xl bg-muted/30 p-2.5">
          <p className="m-0 text-sm font-medium">{providerName(clip.provider)} · {guidanceName(clip.guidance, say)}</p>
          <Preview clip={clip} label={say(`Play ${providerName(clip.provider)} comparison`, `Odtwórz porównanie ${providerName(clip.provider)}`)}
            say={say} disabled={locked} onUse={onExample} />
        </div>)}
        <BlindComparisonActions ready={readyForAll} hasResults={Boolean(batch)} disabled={locked} say={say}
          onListen={() => openBlind(true)} onRun={() => void runAll()} />
        {operation === "comparison" && <p role="status" className="m-0 text-sm text-muted-foreground">{progress
          ? say(`Preparing clip ${progress.done + 1} of ${progress.total}…`, `Przygotowuję klip ${progress.done + 1} z ${progress.total}…`)
          : say("Preparing audio…", "Przygotowuję nagranie…")}</p>}
        {failures.comparison && <p role="alert" className="m-0 text-sm">{failures.comparison}</p>}
      </section>
    </section>}
    {batch && <div hidden={!showBlind}>
      <FeedforwardBlindReview key={batch.run} clips={batch.clips} direction={batch.direction}
        original={showBlind ? original : null} say={say} onBack={() => openBlind(false)}
        onReveal={async (judgments: Judgment[]) => (await api<{ results: Revealed[] }>({
          action: "reveal_feedforward", run: batch.run, judgments,
        })).results} />
    </div>}
  </div>;
}
