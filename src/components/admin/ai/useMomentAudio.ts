import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type MomentClip = {
  start: number;
  end: number;
  url?: string | null;
  recordingSeconds?: number;
  recording?: ReturnType<typeof useRecordingBuffer>;
};

// A moment remounts the player. Keep one completed decode in the expanded
// row's lifetime, bounded by the signed playback link. No shared URL cache.
export function useRecordingBuffer(id: string | null, expiresAt = 0) {
  const recording = useMemo(() => ({
    id, expiresAt, decoded: null as { url: string; buffer: AudioBuffer } | null,
    output: { current: null as AudioContext | null },
  }), [id, expiresAt]);
  useEffect(() => {
    const timer = setTimeout(() => { recording.decoded = null; }, Math.max(0, expiresAt - Date.now()));
    return () => {
      clearTimeout(timer);
      recording.decoded = null;
      void recording.output.current?.close();
      recording.output.current = null;
    };
  }, [recording, expiresAt]);
  return recording;
}

type Playback = "idle" | "loading" | "playing" | "error";

// Only the visible moment contributes to the bars. Keep large files streaming.
function peaks(buffer: AudioBuffer, start: number, end: number) {
  const count = 64;
  const samples = buffer.getChannelData(0);
  const first = Math.round(start * buffer.sampleRate);
  const last = Math.min(samples.length, Math.round(end * buffer.sampleRate));
  const width = (last - first) / count;
  const levels = Array.from({ length: count }, (_, i) => {
    let peak = 0;
    for (let j = first + Math.floor(i * width); j < first + (i + 1) * width && j < last; j++) {
      peak = Math.max(peak, Math.abs(samples[j]));
    }
    return peak;
  });
  const max = Math.max(0.001, ...levels);
  return levels.map((level) => Math.max(3, 32 * Math.sqrt(level / max)));
}

export function useMomentAudio(clip?: MomentClip, refreshUrl?: () => Promise<string | null>) {
  const { start = 0, end = 0, url, recordingSeconds, recording } = clip ?? {};
  const [bars, setBars] = useState<number[]>([]);
  const [status, setStatus] = useState<Playback>("idle");
  const [position, setPosition] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const buffer = useRef<AudioBuffer | null>(null);
  const localContext = useRef<AudioContext | null>(null);
  const context = recording?.output ?? localContext;
  const source = useRef<AudioBufferSourceNode | null>(null);
  const frame = useRef(0);
  const attempt = useRef(0);
  const refresh = useRef(refreshUrl);
  refresh.current = refreshUrl;

  const stop = useCallback((at: number | null = null) => {
    attempt.current++;
    cancelAnimationFrame(frame.current);
    if (source.current) {
      source.current.onended = null;
      source.current.stop();
      source.current = null;
    }
    if (audio.current) {
      audio.current.onended = audio.current.ontimeupdate = audio.current.onerror = null;
      if (!audio.current.paused) audio.current.pause();
    }
    setPosition(at);
    setStatus("idle");
  }, []);

  useEffect(() => {
    if (typeof Audio === "undefined") return;
    const node = new Audio();
    setBars([]);
    node.preload = "none";
    if (url) node.src = url;
    audio.current = node;
    const controller = new AbortController();
    async function prepare(address: string) {
      if (!window.OfflineAudioContext || (recordingSeconds ?? end) > 300) return;
      const saved = recording?.decoded;
      let decoded = saved?.url === address && recording && Date.now() < recording.expiresAt
        ? saved.buffer : null;
      if (!decoded) {
        const response = await fetch(address, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Audio request failed");
        const decoder = new OfflineAudioContext(1, 1, 44100);
        decoded = await decoder.decodeAudioData(await response.arrayBuffer());
        if (!controller.signal.aborted && recording && Date.now() < recording.expiresAt) {
          recording.decoded = { url: address, buffer: decoded };
        }
      }
      if (controller.signal.aborted || decoded.duration <= start) return;
      buffer.current = decoded;
      setBars(peaks(decoded, start, end));
    }
    // Media playback remains available when cross-origin decoding is blocked.
    if (url) void prepare(url).catch(() => {
      if (!controller.signal.aborted) node.preload = "metadata";
    });
    return () => {
      controller.abort();
      stop();
      node.removeAttribute("src");
      if (node.networkState !== 0) node.load();
      audio.current = null;
      buffer.current = null;
      // Release the device between moments. Only Play resumes it, on a
      // user gesture. The expanded recording owns and closes its output.
      if (recording) {
        void context.current?.suspend().catch(() => {});
      } else {
        void context.current?.close();
        context.current = null;
      }
    };
  }, [url, start, end, recordingSeconds, recording, context, stop]);

  const play = async (from: number, to: number) => {
    stop(from);
    const requested = attempt.current;
    setStatus("loading");
    const ended = () => {
      if (attempt.current === requested) stop();
    };
    const track = (clock: () => number) => {
      setStatus("playing");
      function tick() {
        if (attempt.current !== requested) return;
        const seconds = clock();
        if (seconds >= to) return ended();
        setPosition(Math.max(from, seconds));
        frame.current = requestAnimationFrame(tick);
      }
      tick();
    };
    const failed = () => {
      if (attempt.current !== requested) return;
      stop(from);
      setStatus("error");
    };

    try {
      const decoded = buffer.current;
      if (decoded && window.AudioContext) {
        const ctx = context.current ??= new AudioContext();
        await ctx.resume();
        if (attempt.current !== requested) return;
        const next = ctx.createBufferSource();
        next.buffer = decoded;
        next.connect(ctx.destination);
        next.onended = ended;
        const began = ctx.currentTime;
        next.start(0, start + from, to - from);
        source.current = next;
        track(() => from + ctx.currentTime - began);
        return;
      }

      // Set the default playback position before play(), including on Safari's
      // first click when metadata may still be pending.
      const node = audio.current;
      if (!node) return failed();
      if ((!node.src || node.error) && refresh.current) {
        const fresh = await refresh.current();
        if (attempt.current !== requested) return;
        if (!fresh) return failed();
        node.src = fresh;
      }
      if (!node.src) return failed();
      node.currentTime = start + from;
      node.onended = ended;
      node.ontimeupdate = () => {
        if (node.currentTime >= start + to) ended();
      };
      await node.play();
      if (attempt.current !== requested) return;
      node.onerror = failed;
      track(() => node.currentTime - start);
    } catch {
      if (attempt.current !== requested) return;
      // Renew a missing or expired signed link before the next user gesture.
      if (refresh.current && audio.current && !buffer.current) {
        const fresh = await refresh.current().catch(() => null);
        if (attempt.current !== requested) return;
        if (fresh && audio.current) audio.current.src = fresh;
      }
      failed();
    }
  };

  return { bars, position, status, play, stop };
}
