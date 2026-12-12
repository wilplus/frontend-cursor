"use client";

import { useEffect, useRef, useState } from "react";
import RecordingBar from "@/components/willab/RecordingBar";
import { TRY_MAX_MS } from "@/services/api/practice";
import { pausePlayback } from "@/lib/media/exclusivePlayback";
import { chatActionClass } from "@/components/willab/chats/chatAction";

export type Capture = { blob: Blob; durationMs: number };

export function PracticeRecorder({ discard, send }: { discard: () => void; send: (capture: Capture) => void }) {
  const [elapsed, setElapsed] = useState<number>();
  const [failed, setFailed] = useState(false);
  const finish = useRef<(() => void) | undefined>(undefined);
  const deliver = useRef(send);
  deliver.current = send;
  useEffect(() => {
    let live = true;
    let media: MediaRecorder | undefined;
    let stream: MediaStream | undefined;
    let clock: ReturnType<typeof setInterval>;
    let limit: ReturnType<typeof setTimeout>;
    function clear() {
      clearInterval(clock);
      clearTimeout(limit);
      stream?.getTracks().forEach(track => track.stop());
    }
    function fail() {
      clear();
      if (live) setFailed(true);
    }
    async function record() {
      pausePlayback();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live) { clear(); return; }
      const chunks: Blob[] = [];
      media = new MediaRecorder(stream);
      const began = Date.now();
      let durationMs = 0;
      const stop = () => {
        if (media?.state !== "recording") return;
        durationMs = Math.min(TRY_MAX_MS, Date.now() - began);
        media.stop();
        clear();
      };
      media.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      media.onerror = fail;
      media.onstop = () => {
        clear();
        if (!live) return;
        if (!chunks.length || !durationMs) { fail(); return; }
        deliver.current({ blob: new Blob(chunks, { type: media?.mimeType || "audio/webm" }), durationMs });
      };
      media.start();
      finish.current = stop;
      setElapsed(0);
      clock = setInterval(() => setElapsed(Date.now() - began), 200);
      limit = setTimeout(stop, TRY_MAX_MS);
    }
    void record().catch(fail);
    return () => {
      live = false;
      if (media?.state === "recording") media.stop();
      clear();
    };
  }, []);
  return failed ? <div role="alert" className="space-x-2">
    <span>Microphone unavailable.</span>
    <button className={chatActionClass} type="button" onClick={discard}>Back</button>
  </div> : <RecordingBar elapsedMs={elapsed ?? 0} onTrash={discard} onStop={elapsed === undefined ? undefined : finish.current} />;
}
