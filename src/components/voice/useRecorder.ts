"use client";

import { useEffect, useRef, useState } from "react";

function recorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac"];
  return types.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

export function fileName(type: string): string {
  if (type.includes("mp4") || type.includes("aac") || type.includes("m4a")) return "recording.mp4";
  if (type.includes("ogg")) return "recording.ogg";
  return "recording.webm";
}

/** The microphone: start, stop with the recorded audio, and a 0..1 level for the button.
 *  `bitsPerSecond` keeps a long recording small enough to send. */
export function useRecorder(bitsPerSecond?: number) {
  const [recording, setRecording] = useState(false);
  const [level, setLevel] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const meter = useRef<number | null>(null);
  const context = useRef<AudioContext | null>(null);

  // Leaving the page turns the microphone off.
  useEffect(() => () => {
    if (meter.current) cancelAnimationFrame(meter.current);
    recorder.current?.stream?.getTracks().forEach((track) => track.stop());
  }, []);

  function stopMeter() {
    if (meter.current) cancelAnimationFrame(meter.current);
    meter.current = null;
    void context.current?.close();
    context.current = null;
    setLevel(0);
  }

  function watchLevel(stream: MediaStream) {
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    analyser.fftSize = 512;
    audio.createMediaStreamSource(stream).connect(analyser);
    context.current = audio;
    const samples = new Uint8Array(analyser.fftSize);
    const tick = () => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) {
        const centered = (sample - 128) / 128;
        sum += centered * centered;
      }
      setLevel(Math.min(1, Math.sqrt(sum / samples.length) * 4));
      meter.current = requestAnimationFrame(tick);
    };
    meter.current = requestAnimationFrame(tick);
  }

  /** False when the microphone is blocked. */
  async function start(): Promise<boolean> {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch {
      return false;
    }
    const mime = recorderMime();
    const media = new MediaRecorder(stream, {
      ...(mime ? { mimeType: mime } : {}),
      ...(bitsPerSecond ? { audioBitsPerSecond: bitsPerSecond } : {}),
    });
    chunks.current = [];
    media.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
    media.start(250);
    recorder.current = media;
    watchLevel(stream);
    setRecording(true);
    return true;
  }

  async function stop(): Promise<Blob | null> {
    const media = recorder.current;
    if (!media) return null;
    const audio = await new Promise<Blob>((resolve) => {
      const finish = () => resolve(new Blob(chunks.current, { type: media.mimeType || "audio/webm" }));
      media.onstop = finish;
      // A phone call ends the recording on its own; what was said is kept.
      if (media.state === "inactive") finish();
      else media.stop();
      media.stream.getTracks().forEach((track) => track.stop());
    });
    recorder.current = null;
    stopMeter();
    setRecording(false);
    return audio.size ? audio : null;
  }

  return { recording, level, start, stop };
}
