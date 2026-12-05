"use client";

import { useEffect, useRef, useState } from "react";
import CoachVideoRecorder from "@/components/willab/CoachVideoRecorder";
import RecordingBar from "@/components/willab/RecordingBar";
import { audioKey, canUseVoxtral, encodeRecording, ExamplePlayer, type Example, type Exercise } from "./InterventionExercise";
import { useRecorder } from "./ShapeFix";
import { patternRequest } from "./speakingPatterns";
import { choiceBubble } from "./ui";

export type CoachVideo = { video: string; content_type: string };
const MAX_VIDEO_BYTES = 2_340_000;
const button = () => `${choiceBubble(false)} self-start`;
const wording = (pl: boolean) => (en: string, polish: string) => pl ? polish : en;

function ReviewVideo({ locale, path, reviewId, video, onVideo, savedVersion, disabled, onBusy }: {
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

type PreviewKind = "voxtral" | "transform" | "read" | "recorded";

function AudioActions({ locale, audio, canClone, canProcess, failure, loading, locked, mic, preview }: {
  locale: string; audio?: Example; canClone: boolean; canProcess: boolean; failure?: "voxtral" | "media";
  loading: boolean; locked: boolean; mic: ReturnType<typeof useRecorder>; preview: (kind: PreviewKind) => Promise<void>;
}) {
  const say = wording(locale === "pl");
  const audioName = audio?.source === "voxtral_fragment"
    ? say("AI example in the speaker’s voice", "Przykład AI głosem mówcy")
    : audio?.content_type === "audio/wav" ? say("Audio preview", "Podgląd audio")
    : say("Coach audio", "Nagranie trenera");
  return <>
    {audio && <div><p className="mb-1 text-sm">{audioName}</p><ExamplePlayer example={audio} title={audioName} /></div>}
    {loading && <p role="status" className="m-0 text-sm">{say("Preparing the example…", "Przygotowuję przykład…")}</p>}
    {failure === "voxtral" || (!canClone && !audio) ? <p className="m-0 text-sm text-muted-foreground">
      {say("A Voxtral example is unavailable for this passage or target. You can record your own.", "Przykład Voxtral jest niedostępny dla tego fragmentu lub celu. Możesz nagrać własny.")}
    </p> : null}
    {failure === "media" || mic.denied ? <p role="alert" className="m-0 text-sm">
      {say("Couldn’t open or record the example. Try again.", "Nie udało się otworzyć lub nagrać przykładu. Spróbuj ponownie.")}
    </p> : null}
    {mic.recording ? <RecordingBar elapsedMs={mic.elapsedMs} onStop={mic.stop} onTrash={mic.discard} /> : <div className="flex flex-wrap gap-2">
      <button type="button" className={button()} disabled={locked} onClick={() => void mic.start()}>
        {say("Record coach audio", "Nagraj głos trenera")}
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

export default function ReviewDemonstration({ active, locale, path, reviewId, exercise, exactLine, voxtral,
  example, onExample, savedExample, video, onVideo, savedVideo, disabled, onBusy }: {
  active: boolean; locale: string; path: string; reviewId: string; exercise: Exercise; exactLine: string;
  voxtral: boolean; example: Example | null; onExample: (media: Example) => void; savedExample?: number;
  video: CoachVideo | null | undefined; onVideo: (media: CoachVideo | null) => void; savedVideo?: number;
  disabled: boolean; onBusy: (busy: boolean) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [failure, setFailure] = useState<"voxtral" | "media">();
  const [available, setAvailable] = useState<{ key: string; example: Example }>();
  const attempted = useRef<string | undefined>(undefined);
  const key = audioKey(exercise);
  const canClone = voxtral && canUseVoxtral(exercise) && (exercise.tool !== "pause" || exercise.line.trim() === exactLine);
  const canProcess = exercise.tool !== "none" && exercise.tool !== "rehearse" && exercise.line.trim() === exactLine;
  const audio = example ?? (available?.key === key ? available.example : undefined);

  async function preview(kind: PreviewKind, blob?: Blob) {
    setLoading(true); setFailure(undefined);
    try {
      const request = kind === "read" ? { action: "read_example", version: savedExample } : {
        action: "preview_example", exercise,
        ...(kind === "voxtral" ? { voxtral: "corrected" } : {}),
        ...(blob ? { example: await encodeRecording(blob) } : {}),
      };
      const media = await patternRequest<Example>(path, "POST", { ...request, guided: true, review_id: reviewId }, 90_000);
      if (kind === "read") setAvailable({ key, example: media });
      else onExample(media);
    } catch { setFailure(kind === "voxtral" ? "voxtral" : "media"); }
    finally { setLoading(false); }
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

  return <section hidden={!active} className={active ? "flex flex-col gap-3" : undefined}>
    <h3 className="m-0 font-semibold">{wording(locale === "pl")("Feedforward example", "Przykład do powtórzenia")}</h3>
    <AudioActions locale={locale} audio={audio} canClone={canClone} canProcess={canProcess} failure={failure}
      loading={loading} locked={disabled || audioBusy || videoBusy} mic={mic} preview={preview} />
    {exercise.tool === "none" && <ReviewVideo locale={locale} path={path} reviewId={reviewId}
      video={video} onVideo={onVideo} savedVersion={savedVideo} disabled={disabled || audioBusy} onBusy={setVideoBusy} />}
  </section>;
}
