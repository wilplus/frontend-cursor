import { useCallback, useEffect, useRef, useState } from "react";
import { claimPlayback, releasePlayback } from "@/lib/media/exclusivePlayback";

/** The source can be a complete Take. Bound both initial play and resume to the selected slice. */
export function useMomentPlayback(source: string | undefined, startMs: number, durationMs: number, onEnd: () => void) {
  const ref = useRef<HTMLAudioElement>(null);
  const done = useRef(onEnd);
  done.current = onEnd;
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const audio = ref.current;
    setElapsed(0);
    setFailed(false);
    setPlaying(false);
    if (!audio || !source) return;
    let boundary: ReturnType<typeof setTimeout> | undefined;
    let finished = false;
    const start = startMs / 1000;
    const end = (startMs + durationMs) / 1000;
    function pause() {
      clearTimeout(boundary);
      setPlaying(false);
      releasePlayback(audio);
    }
    function finish() {
      if (finished || !audio) return;
      finished = true;
      audio.pause();
      pause();
      done.current();
    }
    function tick() {
      if (!audio) return;
      setElapsed(Math.max(0, (audio.currentTime - start) * 1000));
      if (audio.currentTime >= end) finish();
    }
    function schedule() {
      if (!audio) return;
      clearTimeout(boundary);
      if (audio.paused || !Number.isFinite(end)) return;
      const left = (end - audio.currentTime) / (audio.playbackRate || 1);
      if (left <= 0) { finish(); return; }
      boundary = setTimeout(() => { tick(); if (!finished) schedule(); }, Math.max(20, left * 1000));
    }
    function seekStart() {
      if (audio && audio.currentTime < start) audio.currentTime = start;
    }
    function play() { if (audio) { seekStart(); claimPlayback(audio); setPlaying(true); schedule(); } }
    function error() { pause(); setFailed(true); }
    audio.addEventListener("loadedmetadata", seekStart);
    audio.addEventListener("playing", play);
    audio.addEventListener("pause", pause);
    audio.addEventListener("waiting", pause);
    audio.addEventListener("ended", finish);
    audio.addEventListener("timeupdate", tick);
    audio.addEventListener("error", error);
    return () => {
      clearTimeout(boundary);
      audio.removeEventListener("loadedmetadata", seekStart);
      audio.removeEventListener("playing", play);
      audio.removeEventListener("pause", pause);
      audio.removeEventListener("waiting", pause);
      audio.removeEventListener("ended", finish);
      audio.removeEventListener("timeupdate", tick);
      audio.removeEventListener("error", error);
      audio.pause();
      releasePlayback(audio);
    };
  }, [source, startMs, durationMs]);
  const toggle = useCallback(async () => {
    const audio = ref.current;
    if (!audio || !source) return;
    if (!audio.paused) { audio.pause(); return; }
    const at = audio.currentTime * 1000;
    try {
      if (at < startMs || at >= startMs + durationMs) audio.currentTime = startMs / 1000;
      setFailed(false);
      await audio.play();
    } catch {
      if (ref.current === audio) setFailed(true);
    }
  }, [source, startMs, durationMs]);
  return { ref, playing, failed, elapsed, toggle };
}
