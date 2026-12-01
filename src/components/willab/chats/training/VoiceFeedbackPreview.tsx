"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { startPaceMic, type PaceMic } from "@/lib/willab/pace/paceMic";
import PaceScale from "../../pace/PaceScale";
import { choiceBubble } from "./ui";

export type VoiceTool = "sniper" | "pause" | "pitch" | "loudness";

function Plot({ values, tool, label }: { values: Array<number | null>; tool: VoiceTool; label: string }) {
  const reference = values.find((value): value is number => value !== null);
  return <div role="img" aria-label={label}
    className="flex h-16 items-end gap-px overflow-hidden rounded-lg border border-border bg-muted/40 px-2 py-2">
    {values.map((value, index) => {
      const level = value === null ? 0 : tool === "pause" ? value
        : 0.5 + (value - (reference ?? value)) / (tool === "pitch" ? 16 : 40);
      return <div key={index} aria-hidden="true" className="min-w-0 flex-1 rounded-t-sm bg-primary/80"
        style={{ height: `${Math.min(1, Math.max(0, level)) * 100}%` }} />;
    })}
  </div>;
}

/** A short, local audition. It neither records audio nor supplies speaker outcomes. */
export default function VoiceFeedbackPreview({ tool, polish, disabled }: { tool: VoiceTool; polish: boolean; disabled: boolean }) {
  const [values, setValues] = useState<Array<number | null>>([]);
  const [state, setState] = useState<"idle" | "starting" | "live" | "blocked">("idle");
  const activity = useRef<number | null>(null);
  const input = useRef<PaceMic | null>(null);
  const timer = useRef<number | null>(null);
  const request = useRef(0);
  const pitch = useRef<number | null>(null);
  const axis = {
    sniper: polish ? "Bieżące tempo" : "Live cadence",
    pause: polish ? "Mowa i pauzy" : "Speech and pauses",
    pitch: polish ? "Względna wysokość głosu" : "Relative pitch",
    loudness: polish ? "Względna głośność" : "Relative loudness",
  }[tool];
  const release = useCallback(() => {
    request.current += 1;
    input.current?.stop();
    input.current = null;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => release, [release]);
  useEffect(() => {
    if (disabled) { release(); setState("idle"); }
  }, [disabled, release]);
  function stop() { release(); setState("idle"); }
  async function begin() {
    const token = ++request.current;
    setState("starting"); setValues([]); pitch.current = null; activity.current = null;
    let ticks = 0;
    let speaking = false;
    const opened = await startPaceMic((frame) => {
      if (request.current !== token) return;
      activity.current = frame.activity;
      speaking ||= frame.voiced;
      if (!speaking || tool === "sniper" || ++ticks % 10 !== 0) return;
      const value = tool === "pitch" ? (frame.voiced ? pitch.current : null)
        : tool === "loudness" ? (frame.voiced ? frame.db : null) : Number(!frame.pauseMs);
      setValues((old) => [...old.slice(-99), value]);
    }, undefined, tool === "pitch" ? (hz) => {
      pitch.current = hz ? 12 * Math.log2(hz / 100) : null;
    } : undefined);
    if (request.current !== token) { opened?.stop(); return; }
    if (!opened) { setState("blocked"); return; }
    input.current = opened;
    timer.current = window.setTimeout(stop, 20_000);
    setState("live");
  }
  return <section className="flex flex-col gap-2 rounded-lg border border-border p-3" aria-label={axis}>
    <h4 className="m-0 text-sm font-medium">{axis}</h4>
    {tool === "sniper" ? <PaceScale className="h-12" activity={() => activity.current} label={axis} asleep={state !== "live"} />
      : <Plot values={values} tool={tool} label={axis} />}
    <button className={`${choiceBubble(false)} self-start`} type="button" disabled={disabled || state === "starting"}
      onClick={() => state === "live" ? stop() : void begin()}>
      {state === "live" ? (polish ? "Zatrzymaj podgląd" : "Stop preview")
        : (polish ? "Wypróbuj mikrofon" : "Try with microphone")}
    </button>
    {state === "blocked" ? <p role="alert" className="m-0 text-sm">
      {polish ? "Mikrofon jest niedostępny." : "The microphone is unavailable."}
    </p> : null}
  </section>;
}
