"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import PaceScale from "@/components/willab/pace/PaceScale";
import { EXAMPLE_DRILL_COPY as COPY } from "../example-drill/exampleDrillCopy";
import { AccentBarePlayer, AccentMePlayer } from "./AccentWavePlayer";
import { ACCENT_FLAT_SRC } from "./accentCopy";

const AI_SRC = "/examples/founder-take-ai.mp3";
const PACE: readonly (readonly [number, number | null])[] = [
  [0, null], [0.6, 0.22], [1.6, 0.12], [2.4, 0.2], [3.2, 0.08], [4.0, 0.15],
  [4.8, 0.48], [6.0, 0.58], [7.2, 0.5], [8.4, 0.6], [9.4, 0.52], [10.4, null], [11.4, null],
];

function setPaceAt(seconds: number): number | null {
  const t = seconds % PACE[PACE.length - 1][0];
  for (let i = PACE.length - 1; i >= 0; i--) if (t >= PACE[i][0]) return PACE[i][1];
  return null;
}

function useExampleCalls() {
  const [call, setCall] = useState<"said" | "ai" | null>("said");
  const [awake, setAwake] = useState(false);
  const startedAt = useRef<number | null>(null);
  const activity = () => {
    const now = typeof performance === "undefined" ? 0 : performance.now();
    if (startedAt.current === null) startedAt.current = now;
    return setPaceAt((now - startedAt.current) / 1000);
  };
  const wake = () => {
    if (awake) return;
    startedAt.current = null;
    setCall(null);
    setAwake(true);
  };
  return {
    call, awake, activity, wake,
    played: () => setCall(null),
    saidEnded: () => setCall((c) => (c === null && !awake ? "ai" : c)),
  };
}

/* -------------------------------------------------------------------------- */
/*  /accent — the example drill as it last looked: grey wave player for the   */
/*  flat voice, orange bubble for the AI voice. The landing and               */
/*  /example-drill are a different page and stay as they are.                 */
/* -------------------------------------------------------------------------- */

const TITLE = "text-[38px] font-semibold leading-[1.1] tracking-tight [text-wrap:balance]";
const HEAD = "text-[26px] font-semibold leading-snug [text-wrap:balance]";
const BODY = "text-[20px] leading-relaxed";
const NO_TIMER = "[&_.tabular-nums]:hidden";

function Rich({ text }: { text: string }) {
  const m = text.match(/^\*\*(.+?)\*\*\s*(.*)$/);
  if (!m) return <>{text}</>;
  return (
    <>
      <strong className="font-semibold">{m[1]}</strong> {m[2]}
    </>
  );
}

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

function Voice({
  head,
  signs,
  good,
  children,
}: {
  head: string;
  signs: readonly string[];
  good: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <h3 className={`font-semibold ${BODY}`}>{head}</h3>
      <ul className="mt-2 flex flex-col gap-2">
        {signs.map((sign) => (
          <li key={sign} className={`flex items-start gap-3 ${BODY}`}>
            <span
              aria-hidden="true"
              className={`mt-[2px] flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                good ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                {good ? <path d="m5 12.5 4.5 4.5L19 7" /> : <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />}
              </svg>
            </span>
            {sign}
          </li>
        ))}
      </ul>
      <div className={`mt-4 ${NO_TIMER}`}>{children}</div>
    </div>
  );
}

export default function AccentDrill() {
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
      <div className="mx-auto w-full max-w-[40rem] px-5">
        <header className="pt-12 text-center sm:pt-16">
          <h1 className={TITLE}>{COPY.title}</h1>
          <p className={`mt-4 ${BODY}`}>{COPY.lede}</p>
        </header>

        <div className="mt-10 overflow-hidden rounded-[28px] border border-border bg-muted">
          <div className="flex items-center gap-3 border-b border-border bg-background px-5 py-4">
            <span aria-hidden="true" className="h-10 w-10 shrink-0 rounded-full bg-foreground/15" />
            <p className={`font-semibold ${BODY}`}>{COPY.chatName}</p>
          </div>

          <ol className="flex flex-col gap-4 p-3 sm:p-5">
            <Step n={1} title={ff.title}>
              <p className={BODY}>{ff.lede}</p>
              <div className="mt-6 flex flex-col gap-8">
                <Voice head={ff.flat.head} signs={ff.flat.signs} good={false}>
                  <div
                    className={`rounded-2xl bg-muted px-4 py-3 ${call === "said" ? "example-call example-ripple" : ""}`}
                    onPlay={played}
                    onEnded={saidEnded}
                  >
                    <AccentBarePlayer seed="welcome-example-said" src={ACCENT_FLAT_SRC} label={ff.flat.head} />
                  </div>
                </Voice>
                <Voice head={ff.charismatic.head} signs={ff.charismatic.signs} good>
                  <p className={`font-semibold ${BODY}`}>AI version of your voice</p>
                  <div
                    className={`mt-2 [&_[data-walk-me]]:ml-0 [&_[data-walk-me]]:w-full ${call === "ai" ? "example-call" : ""}`}
                    onPlay={played}
                    onEnded={wake}
                  >
                    <AccentMePlayer seed="welcome-example-ai" src={AI_SRC} label="AI version of your voice" />
                  </div>
                </Voice>
              </div>
            </Step>

            <Step n={2} title={COPY.feedback.title}>
              <p className={BODY}>{COPY.feedback.lede}</p>
              <div
                ref={scaleRef}
                onClick={wake}
                className={`mt-4 rounded-2xl bg-muted px-4 py-2 ${scaleOn ? "" : "cursor-pointer"}`}
              >
                <PaceScale
                  activity={activity}
                  asleep={!scaleOn}
                  label="The pace scale"
                  className="h-[clamp(96px,26vw,130px)]"
                />
              </div>
              <p className={`mt-3 font-semibold ${BODY}`}>{COPY.feedback.animation}</p>
            </Step>

            <Step n={3} title={COPY.coach.title}>
              <video
                controls
                playsInline
                preload="metadata"
                poster="/examples/coach-video-mock.jpg"
                src="/examples/coach-video-mock.mp4"
                className="mx-auto block aspect-[9/16] w-full max-w-[17rem] rounded-3xl bg-black object-cover"
              />
            </Step>
          </ol>
        </div>

        <section className="mt-16">
          <div className="divide-y divide-border border-y border-border">
            {COPY.faq.items
              .filter((item) => item.q !== "What do I get as a tutor?")
              .map((item) => (
              <details key={item.q} className="group py-2">
                <summary
                  className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 ${HEAD} [&::-webkit-details-marker]:hidden`}
                >
                  {item.q}
                  <svg
                    width="24"
                    height="24"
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
                <div className={`flex flex-col gap-4 pb-6 ${BODY}`}>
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
