"use client";

import { useState, type ReactNode } from "react";
import WalkPlayer from "@/components/willab/walk/WalkPlayer";
import { WALK_COPY } from "@/components/willab/idealEditCopy";
import { ACCENT_CLIP_SRC, ACCENT_CORRECTED_SRC, ACCENT_COPY as COPY } from "./accentCopy";

/* -------------------------------------------------------------------------- */
/*  /accent — three steps for an accent coach and their student.              */
/*                                                                            */
/*  1 Listen: the Slavic-accent take, in grey, with the signs of this take.   */
/*  2 Corrected voice: the same line with the voice moving, the example       */
/*     drill's AI clip, in orange, and labelled. 3 Say it back. No pace       */
/*     scale and no filler count.                                             */
/*                                                                            */
/*  The same three type sizes as the example drill, and the same step cards. */
/*  The players' timers are hidden, since they would be a fourth size. The    */
/*  first play button calls, then the corrected one.                          */
/* -------------------------------------------------------------------------- */

const TITLE = "text-[38px] font-semibold leading-[1.1] tracking-tight [text-wrap:balance]";
const HEAD = "text-[26px] font-semibold leading-snug [text-wrap:balance]";
const BODY = "text-[20px] leading-relaxed";
/** Hides the wave player's timer, which is drawn smaller than BODY. */
const NO_TIMER = "[&_.tabular-nums]:hidden";

/** One numbered step. */
function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="rounded-3xl rounded-tl-lg bg-background p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground font-semibold text-background ${BODY}`}
        >
          {n}
        </span>
        <h2 className={HEAD}>{title}</h2>
      </div>
      <div className="mt-4">{children}</div>
    </li>
  );
}

/** Grey crosses for what this take does; orange ticks for what to try. */
function Signs({ signs, good }: { signs: readonly string[]; good: boolean }) {
  const mark = good ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground";
  return (
    <ul className="mt-4 flex flex-col gap-2">
      {signs.map((sign) => (
        <li key={sign} className={`flex items-start gap-3 ${BODY}`}>
          <span aria-hidden="true" className={`mt-[2px] flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${mark}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              {good ? <path d="m5 12.5 4.5 4.5L19 7" /> : <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />}
            </svg>
          </span>
          {sign}
        </li>
      ))}
    </ul>
  );
}

/** The line to say back, in the speaker's words. */
function Line() {
  return <p className={`mt-4 ${BODY}`}>“{COPY.line}”</p>;
}

export default function AccentDrill() {
  const [call, setCall] = useState<"slavic" | "corrected" | null>("slavic");
  const slavicCall = call === "slavic" ? "example-call example-ripple" : "";
  const correctedCall = call === "corrected" ? "example-call" : "";

  return (
    <main className="bg-background pb-16 pt-[env(safe-area-inset-top)] text-foreground">
      <div className="mx-auto w-full max-w-[40rem] px-5">
        <header className="pt-12 text-center sm:pt-16">
          <h1 className={TITLE}>{COPY.title}</h1>
          <p className={`mt-4 ${BODY}`}>{COPY.lede}</p>
        </header>

        <ol className="mt-10 flex flex-col gap-4 rounded-[28px] border border-border bg-muted p-3 sm:p-5">
          <Step n={1} title={COPY.listen.title}>
            <p className={BODY}>{COPY.listen.lede}</p>
            <div
              className={`mt-4 rounded-2xl bg-muted px-4 py-3 ${NO_TIMER} ${slavicCall}`}
              onPlay={() => setCall(null)}
              onEnded={() => setCall((current) => (current === null ? "corrected" : current))}
            >
              <WalkPlayer look="bare" seed="accent-slavic" src={ACCENT_CLIP_SRC} label={COPY.listen.clip} />
            </div>
            <Signs signs={COPY.listen.signs} good={false} />
            <Line />
          </Step>

          <Step n={2} title={COPY.corrected.title}>
            <p className={BODY}>{COPY.corrected.lede}</p>
            <p className={`mt-4 font-semibold ${BODY}`}>{WALK_COPY.aiVoiceLabel}</p>
            <div
              className={`mt-2 [&_[data-walk-me]]:ml-0 [&_[data-walk-me]]:w-full ${NO_TIMER} ${correctedCall}`}
              onPlay={() => setCall(null)}
            >
              <WalkPlayer look="me" seed="accent-corrected" src={ACCENT_CORRECTED_SRC} label={WALK_COPY.aiVoiceLabel} />
            </div>
            <Signs signs={COPY.corrected.signs} good />
          </Step>

          <Step n={3} title={COPY.try.title}>
            <p className={BODY}>{COPY.try.lede}</p>
            <Line />
          </Step>
        </ol>
      </div>
    </main>
  );
}
