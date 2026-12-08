"use client";

import { useEffect, useRef, useState } from "react";
import CoachVideoRecorder from "@/components/willab/CoachVideoRecorder";
import RecordingBar from "@/components/willab/RecordingBar";
import { audioKey, canUseVoxtral, encodeRecording, ExamplePlayer, type Example, type Exercise } from "./InterventionExercise";
import { useRecorder } from "./ShapeFix";
import { patternInput, patternRequest } from "./speakingPatterns";
import { choiceBubble } from "./ui";

export type CoachVideo = { video: string; content_type: string };
const MAX_VIDEO_BYTES = 2_340_000;
const button = (primary = false) => `${choiceBubble(primary)} self-start`;
const wording = (pl: boolean) => (en: string, polish: string) => pl ? polish : en;

export function ReviewVideo({ locale, path, reviewId, video, onVideo, savedVersion, disabled, onBusy }: {
  locale: string; path: string; reviewId: string; video: CoachVideo | null | undefined;
  onVideo: (media: CoachVideo | null) => void; savedVersion?: number; disabled: boolean; onBusy: (busy: boolean) => void;
}) {
  const say = wording(locale === "pl");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [failure, setFailure] = useState("");
  const [saved, setSaved] = useState<CoachVideo>();
  const shown = video === undefined ? saved : video;
  const locked = disabled || loading || recording;
  useEffect(() => onBusy(loading || recording), [loading, recording, onBusy]);

  async function attach(file: File) {
    if (file.size > MAX_VIDEO_BYTES) {
      setFailure(say("Choose a smaller video or record a short one.", "Wybierz mniejszy film lub nagraj krótki."));
      return;
    }
    setLoading(true); setFailure("");
    try {
      const data = await encodeRecording(file);
      onVideo({ video: data.audio, content_type: data.content_type });
    } catch { setFailure(say("Couldn’t attach the video.", "Nie udało się dodać filmu.")); }
    finally { setLoading(false); }
  }

  async function load() {
    setLoading(true); setFailure("");
    try {
      setSaved(await patternRequest<CoachVideo>(path, "POST", {
        action: "read_video", review_id: reviewId, version: savedVersion, guided: true,
      }));
    } catch { setFailure(say("Couldn’t load the video.", "Nie udało się wczytać filmu.")); }
    finally { setLoading(false); }
  }

  return <>
    {shown && <video aria-label={say("Coach video", "Film trenera")} className="max-h-80 self-start rounded-xl"
      controls playsInline preload="metadata" src={`data:${shown.content_type};base64,${shown.video}`} />}
    {failure && <p role="alert" className="m-0 text-sm">{failure}</p>}
    <div className="flex flex-wrap items-center gap-2">
      <CoachVideoRecorder onRecorded={(file) => void attach(file)} disabled={disabled || loading}
        maxBytes={MAX_VIDEO_BYTES} maxDuration={25} onRecordingChange={setRecording}
        label={say("Record coach video", "Nagraj film trenera")} />
      <label className={`${button()} cursor-pointer`}>
        {say("Upload video", "Wgraj film")}
        <input className="sr-only" type="file" accept="video/webm,video/mp4" disabled={locked} onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void attach(file);
        }} />
      </label>
      {savedVersion && video === undefined && !saved ? <button type="button" className={button()} disabled={locked}
        onClick={() => void load()}>{say("Play saved video", "Odtwórz zapisany film")}</button> : null}
      {(shown || (savedVersion && video === undefined)) && <button type="button" className={button()} disabled={locked}
        onClick={() => onVideo(null)}>{say("Remove video", "Usuń film")}</button>}
    </div>
  </>;
}

type PreviewKind = "voxtral" | "transform" | "read" | "recorded" | "revoice";

function AudioPreview({ audio, title }: { audio: Example; title: string }) {
  return <div><p className="mb-1 text-sm">{title}</p><ExamplePlayer example={audio} title={title} /></div>;
}

function isCoachAudio(audio?: Example) {
  return audio?.source === "coach_recording" ||
    (audio && !audio.source && ["audio/webm", "audio/mp4", "audio/ogg"].includes(audio.content_type));
}

function separateAudio(audio?: Example, initial?: Example) {
  const coached = audio?.source === "elevenlabs_coach" ? audio : undefined;
  const demo = coached?.coach_demo ?? (isCoachAudio(audio) ? audio : undefined);
  const starting = initial ?? (demo || coached ? undefined : audio);
  return { coached, demo, starting };
}

function AudioActions({ locale, audio, canClone, canProcess, failure, loading, locked, mic, preview, compactReview }: {
  locale: string; audio?: Example; canClone: boolean; canProcess: boolean; failure?: "voxtral" | "media";
  loading: boolean; locked: boolean; mic: ReturnType<typeof useRecorder>; preview: (kind: PreviewKind) => Promise<void>;
  compactReview: boolean;
}) {
  const say = wording(locale === "pl");
  return <>
    {loading && <p role="status" className="m-0 text-sm">{say("Preparing the example…", "Przygotowuję przykład…")}</p>}
    {!compactReview && (failure === "voxtral" || (!canClone && !audio)) ? <p className="m-0 text-sm text-muted-foreground">
      {say("A Voxtral example is unavailable for this passage or target. You can record your own.", "Przykład Voxtral jest niedostępny dla tego fragmentu lub celu. Możesz nagrać własny.")}
    </p> : null}
    {failure === "media" || mic.denied ? <p role="alert" className="m-0 text-sm">
      {say("Couldn’t open or record the example. Try again.", "Nie udało się otworzyć lub nagrać przykładu. Spróbuj ponownie.")}
    </p> : null}
    {mic.recording ? <RecordingBar elapsedMs={mic.elapsedMs} onStop={mic.stop} onTrash={mic.discard} /> : <div className="flex flex-wrap gap-2">
      <button type="button" className={button()} disabled={locked} onClick={() => void mic.start()}>
        {compactReview ? say("Record demonstration", "Nagraj demonstrację") : say("Record coach audio", "Nagraj głos trenera")}
      </button>
      {canProcess && !audio && <button type="button" className={button()} disabled={locked} onClick={() => void preview("transform")}>
        {say("Generate audio preview", "Wygeneruj podgląd audio")}
      </button>}
      {canClone && failure === "voxtral" && <button type="button" className={button()} disabled={locked} onClick={() => void preview("voxtral")}>
        {say("Retry Voxtral", "Ponów próbę z Voxtral")}
      </button>}
    </div>}
  </>;
}

function FeedforwardPlayers({ locale, starting, demo, coached, canRevoice, direction, locked, error,
  onDirection, onGenerate, compactReview }: {
  locale: string; starting?: Example; demo?: Example; coached?: Example;
  canRevoice: boolean; direction: string; locked: boolean; error: string; compactReview: boolean;
  onDirection: (value: string) => void; onGenerate: () => void;
}) {
  const say = wording(locale === "pl");
  const localPreview = demo?.local_preview === true;
  const previewReady = localPreview && demo.delivery_direction === direction.trim();
  const directionInput = <label className="flex flex-col gap-1 text-sm">
    {say("Delivery direction (optional)", "Wskazówka dotycząca sposobu mówienia (opcjonalnie)")}
    <textarea value={direction} maxLength={500} rows={2} disabled={locked}
      placeholder={say("A little slower, with a lower pitch at the end.", "Trochę wolniej, z niższym tonem na końcu.")}
      className={patternInput} onChange={(event) => onDirection(event.target.value)} />
  </label>;
  return <>
    {starting && <AudioPreview audio={starting} title={starting.local_preview ? say("Sample demonstration", "Przykładowa demonstracja")
      : compactReview ? say("Suggested demonstration", "Proponowana demonstracja") : starting.source === "voxtral_fragment"
      ? say("AI example in the speaker’s voice", "Przykład AI głosem mówcy")
      : say("Audio preview", "Podgląd audio")} />}
    {demo && <AudioPreview audio={demo} title={say("Coach audio", "Nagranie trenera")} />}
    {canRevoice && <div className="flex flex-col gap-2">
      {compactReview ? <details className="text-sm">
        <summary className="w-fit cursor-pointer py-2 font-medium">
          {direction.trim() ? say("Edit delivery direction", "Edytuj wskazówkę") : say("Add delivery direction", "Dodaj wskazówkę")}
        </summary>
        <div className="pb-2">{directionInput}</div>
      </details> : directionInput}
      <button type="button" className={button(true)} disabled={locked} onClick={onGenerate}>
        {localPreview ? say("Preview delivery", "Sprawdź sposób mówienia")
          : say("Generate in the speaker’s voice", "Wygeneruj głosem mówcy")}
      </button>
      {localPreview ? <p role="status" className="m-0 text-sm text-muted-foreground">
        {previewReady ? say("Preview ready. Play your coach recording above.", "Podgląd jest gotowy. Odtwórz nagranie trenera powyżej.")
          : say("This preview uses coach audio. Voice conversion needs a connected Take.",
            "Podgląd korzysta z nagrania trenera. Zmiana głosu wymaga połączonego ujęcia.")}
      </p> : !compactReview && <p className="m-0 text-sm text-muted-foreground">
        {say("Uses your delivery with the speaker’s AI voice in ElevenLabs.",
          "Wykorzystuje sposób mówienia trenera i głos AI mówcy w ElevenLabs.")}
      </p>}
    </div>}
    {coached && <AudioPreview audio={coached}
      title={say("Coach-guided example in the speaker’s voice", "Przykład głosem mówcy według nagrania trenera")} />}
    {error && <p role="alert" className="m-0 text-sm">{error}</p>}
  </>;
}

async function exampleRequest(kind: PreviewKind, exercise: Exercise, audio: Example | undefined,
  version: number | undefined, direction: string, blob?: Blob) {
  if (kind === "read") return { action: "read_example", version };
  if (kind === "revoice") return {
    action: "preview_coach_voice", exercise, delivery_direction: direction,
    ...(audio?.receipt ? { example: audio } : { version }),
  };
  return {
    action: "preview_example", exercise,
    ...(kind === "voxtral" ? { voxtral: "corrected" } : {}),
    ...(blob ? { example: await encodeRecording(blob) } : {}),
  };
}

function demonstrationOptions(exercise: Exercise, exactLine: string, voxtral: boolean, audio?: Example, savedExample?: number) {
  const exact = exercise.line.trim() === exactLine;
  return {
    canClone: voxtral && canUseVoxtral(exercise) && (exercise.tool !== "pause" || exact),
    canProcess: exercise.tool !== "none" && exercise.tool !== "rehearse" && exact,
    canRevoice: Boolean(audio?.receipt || savedExample) && (exercise.tool === "none" || exact),
  };
}

export default function ReviewDemonstration({ active, locale, path, reviewId, exercise, exactLine, voxtral,
  example, onExample, suggested, savedExample, video, onVideo, savedVideo, disabled, onBusy, compactReview = false }: {
  active: boolean; locale: string; path: string; reviewId: string; exercise: Exercise; exactLine: string;
  voxtral: boolean; example: Example | null; onExample: (media: Example) => void; suggested?: Example; savedExample?: number;
  video: CoachVideo | null | undefined; onVideo: (media: CoachVideo | null) => void; savedVideo?: number;
  disabled: boolean; onBusy: (busy: boolean) => void; compactReview?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [failure, setFailure] = useState<"voxtral" | "media">();
  const [available, setAvailable] = useState<{ key: string; example: Example }>();
  const [initial, setInitial] = useState<{ key: string; example: Example }>();
  const [written, setWritten] = useState<{ key: string; direction: string }>();
  const [voiceError, setVoiceError] = useState("");
  const attempted = useRef<string | undefined>(undefined);
  const key = audioKey(exercise);
  const audio = example ?? (available?.key === key ? available.example : undefined);
  const { canClone, canProcess, canRevoice } = demonstrationOptions(exercise, exactLine, voxtral, audio, savedExample);
  const { coached, demo, starting } = separateAudio(audio, initial?.key === key ? initial.example : suggested);
  const direction = (written?.key === key ? written.direction : audio?.delivery_direction) ?? "";

  async function preview(kind: PreviewKind, blob?: Blob) {
    setLoading(true); setFailure(undefined); setVoiceError("");
    try {
      const request = await exampleRequest(kind, exercise, audio, savedExample, direction, blob);
      const media = await patternRequest<Example>(path, "POST", { ...request, guided: true, review_id: reviewId }, 95_000);
      if (kind === "read") {
        setAvailable({ key, example: media });
      } else {
        if (kind === "voxtral" || kind === "transform") setInitial({ key, example: media });
        onExample(media);
      }
    } catch (error) {
      if (kind === "revoice") setVoiceError(error instanceof Error ? error.message : "");
      else setFailure(kind === "voxtral" ? "voxtral" : "media");
    } finally { setLoading(false); }
  }

  const mic = useRecorder(15, (blob) => void preview("recorded", blob));
  const audioBusy = loading || mic.requesting || mic.recording;
  useEffect(() => onBusy(audioBusy || videoBusy), [audioBusy, videoBusy, onBusy]);
  useEffect(() => {
    if (!active || disabled || audio || attempted.current === key) return;
    if (savedExample || canClone) {
      attempted.current = key;
      void preview(savedExample ? "read" : "voxtral");
    }
    // Generate once for the exact target when this step is first shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, key, savedExample, canClone, disabled, audio]);

  const say = wording(locale === "pl");
  const locked = disabled || audioBusy || videoBusy;
  return <section hidden={!active} className={active ? "flex flex-col gap-3" : undefined}>
    <h3 className={compactReview ? "m-0 text-lg font-semibold tracking-tight" : "m-0 font-semibold"}>
      {compactReview ? say("Demonstration", "Demonstracja") : say("Feedforward example", "Przykład do powtórzenia")}
    </h3>
    <FeedforwardPlayers locale={locale} starting={starting} demo={demo} coached={coached} canRevoice={Boolean(demo) && canRevoice}
      direction={direction} locked={locked} error={voiceError} compactReview={compactReview}
      onDirection={(value) => setWritten({ key, direction: value })} onGenerate={() => void preview("revoice")} />
    <AudioActions locale={locale} audio={audio} canClone={canClone} canProcess={canProcess} failure={failure}
      loading={loading} locked={locked} mic={mic} preview={preview} compactReview={compactReview} />
    {exercise.tool === "none" && (!compactReview || savedVideo || video) && <ReviewVideo locale={locale} path={path} reviewId={reviewId}
      video={video} onVideo={onVideo} savedVersion={savedVideo} disabled={disabled || audioBusy} onBusy={setVideoBusy} />}
  </section>;
}
