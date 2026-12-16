"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import WalkPlayer from "@/components/willab/walk/WalkPlayer";
import WalkMessage from "@/components/willab/walk/WalkMessage";
import PaceScale from "@/components/willab/pace/PaceScale";
import { WALK_COPY } from "@/components/willab/idealEditCopy";
import { TEMPO_COPY } from "@/lib/willab/tempoStep";
import {
  AI_SRC,
  SAID_SRC,
  WELCOME_EXAMPLE_COPY,
  useExampleCalls,
} from "@/components/willab/WelcomeExample";
import { EXAMPLE_DRILL_COPY as COPY, TRY_HREF } from "./exampleDrillCopy";

/* -------------------------------------------------------------------------- */
/*  The example on its own page. The middle column is the overlay's example   */
/*  as it is (same clips, lines, Sniper and call order, `useExampleCalls`).   */
/*  On a wide screen the steps sit on the left, level with what they point    */
/*  at, and the two drills on the right; on a phone each step comes just      */
/*  before its part and each drill just after.                                */
/* -------------------------------------------------------------------------- */

function Step({ n, className, children }: { n: number; className: string; children: ReactNode }) {
  const step = COPY.steps[n - 1];
  return (
    <div className={`flex gap-3 lg:max-w-[17rem] lg:justify-self-end ${className}`}>
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[12px] font-semibold text-primary-foreground"
      >
        {n}
      </span>
      <div className="text-[14px] leading-relaxed">
        <p className="font-semibold text-foreground">{step.head}</p>
        <p className="mt-0.5 text-muted-foreground">{step.body}</p>
        {children}
      </div>
    </div>
  );
}

function Drill({ drill, className }: { drill: keyof typeof COPY.drills; className: string }) {
  const { name, body } = COPY.drills[drill];
  return (
    <aside
      className={`rounded-2xl border border-border p-4 text-[14px] leading-relaxed lg:max-w-[17rem] lg:self-start ${className}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">{name}</p>
      <p className="mt-2 text-muted-foreground">{body}</p>
    </aside>
  );
}

export default function ExampleDrill() {
  const { call, awake, activity, wake, played, saidEnded } = useExampleCalls();

  return (
    <main className="bg-background pb-12 pt-[env(safe-area-inset-top)] text-foreground">
      <div className="mx-auto flex w-full max-w-[76rem] px-5 pt-4">
        <Link
          href="/"
          className="px-1 py-1 text-[14px] font-semibold text-foreground no-underline transition-colors hover:text-foreground/80"
        >
          WillpowerLab
        </Link>
      </div>

      <header className="mx-auto w-full max-w-[40rem] px-5 pb-8 pt-8 text-center lg:pb-12 lg:pt-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {WELCOME_EXAMPLE_COPY.title}
        </p>
        <h1 className="mt-3 text-[32px] font-semibold leading-[1.1] tracking-tight sm:text-[40px]">
          {COPY.title}
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{COPY.lede}</p>
      </header>

      <div className="mx-auto grid w-full max-w-[30rem] grid-cols-1 gap-y-3 px-5 lg:max-w-[76rem] lg:grid-cols-[minmax(0,1fr)_30rem_minmax(0,1fr)] lg:gap-x-10">
        {/* 1 · his Take */}
        <Step n={1} className="mb-1 lg:col-start-1 lg:row-start-1 lg:mb-0" />
        <div className="flex flex-col gap-3 lg:col-start-2 lg:row-start-1">
          <div
            className={call === "said" ? "example-call example-ripple" : undefined}
            onPlay={played}
            onEnded={saidEnded}
          >
            <WalkPlayer look="me" seed="welcome-example-said" src={SAID_SRC} label={WELCOME_EXAMPLE_COPY.title} />
          </div>
          <p className="text-[15px] leading-relaxed text-muted-foreground">{WELCOME_EXAMPLE_COPY.said}</p>
        </div>

        {/* 2 · the AI version */}
        <Step n={2} className="mb-1 mt-4 lg:col-start-1 lg:row-start-2 lg:mb-0 lg:mt-0" />
        <div className="lg:col-start-2 lg:row-start-2">
          <WalkMessage wide>
            <span>{WELCOME_EXAMPLE_COPY.better}</span>
            <span className="mt-2 flex items-center gap-[7px] text-[14px] font-semibold">
              <span
                aria-hidden
                className="inline-flex h-[17px] w-[17px] items-center justify-center rounded-[5px] bg-foreground text-[9.5px] font-bold text-background"
              >
                {WALK_COPY.aiVoiceBadge}
              </span>
              {WALK_COPY.aiVoiceLabel}
            </span>
            <div className={call === "ai" ? "example-call mt-2" : "mt-2"} onPlay={played} onEnded={wake}>
              <WalkPlayer look="bare" seed="welcome-example-ai" src={AI_SRC} label={WALK_COPY.aiVoiceLabel} />
            </div>
          </WalkMessage>
        </div>
        <Drill drill="intonation" className="mt-2 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:mt-0" />

        {/* 3 · the pace scale */}
        <Step n={3} className="mb-1 mt-6 lg:col-start-1 lg:row-start-3 lg:mb-0 lg:mt-6" />
        <div className="flex flex-col gap-3 lg:col-start-2 lg:row-start-3 lg:mt-6">
          <WalkMessage>
            <span>{TEMPO_COPY.game.slow}</span>
          </WalkMessage>
          <WalkMessage>
            <span>{TEMPO_COPY.task(WELCOME_EXAMPLE_COPY.topic)}</span>
          </WalkMessage>
          <div onClick={wake} className={awake ? undefined : "cursor-pointer"}>
            <WalkMessage wide>
              <PaceScale
                activity={activity}
                asleep={!awake}
                label={TEMPO_COPY.scale}
                className="h-[clamp(92px,24vw,140px)]"
              />
            </WalkMessage>
          </div>
        </div>
        <Drill drill="pacing" className="mt-2 lg:col-start-3 lg:row-start-3 lg:mt-6" />
      </div>

      <section className="mx-auto w-full max-w-[40rem] px-5 pt-14">
        <h2 className="text-[22px] font-semibold tracking-tight">{COPY.why.head}</h2>
        {COPY.why.paragraphs.map((p) => (
          <p key={p} className="mt-4 text-[15px] leading-relaxed text-foreground/90">
            {p}
          </p>
        ))}
        <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground">{COPY.why.unknown}</p>
      </section>

      <div className="mt-10 flex justify-center px-5">
        <Link
          href={TRY_HREF}
          className="group inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-7 text-[14px] font-medium text-background no-underline transition hover:bg-foreground/90 active:scale-[0.98]"
        >
          {WELCOME_EXAMPLE_COPY.tryIt}
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full bg-primary transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    </main>
  );
}
