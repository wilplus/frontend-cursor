"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import WalkPlayer from "@/components/willab/walk/WalkPlayer";
import PaceScale from "@/components/willab/pace/PaceScale";
import { WALK_COPY } from "@/components/willab/idealEditCopy";
import { TEMPO_COPY } from "@/lib/willab/tempoStep";
import {
  AI_SRC,
  SAID_SRC,
  WELCOME_EXAMPLE_COPY,
  useExampleCalls,
} from "@/components/willab/WelcomeExample";
import { EXAMPLE_DRILL_COPY as COPY } from "./exampleDrillCopy";

/* -------------------------------------------------------------------------- */
/*  The example drill, one column, in the founder's order (2026-12-17): the   */
/*  demonstration title; the feedforward drill (before, then after in the     */
/*  AI version of the same voice); the voice feedback drill as an animated    */
/*  example; a coach's video; then three questions.                           */
/*                                                                            */
/*  The play buttons call in turn (useExampleCalls, shared with the in-app    */
/*  welcome). The pace scale wakes when the AI clip ends, when it is tapped,  */
/*  or when it scrolls into view, since its section is the animated example.  */
/* -------------------------------------------------------------------------- */

/** "**Lead.** Rest" → the lead in bold. */
function Rich({ text }: { text: string }) {
  const m = text.match(/^\*\*(.+?)\*\*\s*(.*)$/);
  if (!m) return <>{text}</>;
  return (
    <>
      <strong className="font-semibold text-foreground">{m[1]}</strong> {m[2]}
    </>
  );
}

function Section({
  tag,
  title,
  lede,
  children,
}: {
  tag?: string;
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-14 border-t border-border pt-10">
      {tag ? (
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{tag}</p>
      ) : null}
      <h2 className={`text-[24px] font-semibold leading-tight tracking-tight ${tag ? "mt-2" : ""}`}>{title}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{lede}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Step({
  step,
  label,
  head,
  note,
  children,
}: {
  step: string;
  label: string;
  head: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-semibold text-primary-foreground"
        >
          {step}
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
          <p className="mt-0.5 text-[17px] font-semibold leading-snug">{head}</p>
          <p className="mt-0.5 text-[14px] leading-relaxed text-muted-foreground">{note}</p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export default function ExampleDrill() {
  const { call, awake, activity, wake, played, saidEnded } = useExampleCalls();
  const scaleRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = scaleRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const scaleOn = awake || inView;
  const ff = COPY.feedforward;

  return (
    <main className="bg-background pb-16 pt-[env(safe-area-inset-top)] text-foreground">
      <div className="mx-auto w-full max-w-[34rem] px-5">
        <header className="pt-10 text-center sm:pt-14">
          <span className="inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-primary">
            {COPY.demo}
          </span>
          <h1 className="mt-4 text-[32px] font-semibold leading-[1.1] tracking-tight sm:text-[40px]">{COPY.title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{COPY.lede}</p>
        </header>

        <Section title={ff.title} lede={ff.lede}>
          <div className="flex flex-col gap-8">
            <Step {...ff.before}>
              {/* The speaker's own clip, full width here: in a chat it sits
                  to the right as "me"; on this page it would look misaligned. */}
              <div
                className={`[&_[data-walk-me]]:ml-0 [&_[data-walk-me]]:w-full ${call === "said" ? "example-call example-ripple" : ""}`}
                onPlay={played}
                onEnded={saidEnded}
              >
                <WalkPlayer look="me" seed="welcome-example-said" src={SAID_SRC} label={ff.before.label} />
              </div>
              <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{WELCOME_EXAMPLE_COPY.said}</p>
            </Step>
            <Step {...ff.after}>
              <div className="rounded-2xl bg-muted px-4 py-3">
                <span className="flex items-center gap-[7px] text-[14px] font-semibold">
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
              </div>
            </Step>
            <p className="text-[15px] leading-relaxed">{ff.then}</p>
          </div>
        </Section>

        <Section tag={COPY.feedback.tag} title={COPY.feedback.title} lede={COPY.feedback.lede}>
          <div
            ref={scaleRef}
            onClick={wake}
            className={`rounded-2xl bg-muted px-4 pb-3 pt-1 ${scaleOn ? "" : "cursor-pointer"}`}
          >
            <PaceScale
              activity={activity}
              asleep={!scaleOn}
              label={TEMPO_COPY.scale}
              className="h-[clamp(92px,24vw,120px)]"
            />
            <div className="flex justify-between px-[4%] text-[12px] text-muted-foreground">
              {TEMPO_COPY.ends.map((end) => (
                <span key={end}>{end}</span>
              ))}
            </div>
          </div>
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">{COPY.feedback.note}</p>
        </Section>

        <Section title={COPY.coach.title} lede={COPY.coach.lede}>
          {/* A MOCK until the coach's video exists (founder, 2026-12-17:
              "make an example coach video like a mock"). It says "Coach video
              here" and is marked MOCK in the frame; swap the file for the real
              one. The repository's other video, founder-message.mp4, is a
              thank-you for a recording, not a lesson. */}
          <video
            controls
            playsInline
            preload="metadata"
            poster="/examples/coach-video-mock.jpg"
            src="/examples/coach-video-mock.mp4"
            className="mx-auto block aspect-[9/16] w-full max-w-[15rem] rounded-2xl bg-black object-cover"
          />
        </Section>

        <section className="mt-14">
          <div className="divide-y divide-border border-y border-border">
            {COPY.faq.items.map((item) => (
              <details key={item.q} className="group py-1">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                    className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <div className="flex flex-col gap-3 pb-4 text-[15px] leading-relaxed text-muted-foreground">
                  {item.a.map((p) => (
                    <p key={p}>
                      <Rich text={p} />
                    </p>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
