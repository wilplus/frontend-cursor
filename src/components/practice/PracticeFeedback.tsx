"use client";

import { Fragment, useEffect, useId, useState } from "react";
import { Ellipsis, Mic } from "lucide-react";
import { ConversationBubble } from "@/components/willab/chats/TakeConversation";
import WalkPlayer from "@/components/willab/walk/WalkPlayer";
import { WILLAB_CONTENT_RAIL } from "@/lib/willab/layout";
import { cn } from "@/lib/utils";
import type { Instruction, Phrase, PracticeMoment, TryReply } from "@/services/api/practice";
import { ClipButton, type Active, type Playback } from "./PracticePlayback";

type Original = { moment: PracticeMoment; instruction: Instruction; active: Active | null };
export type Attempt = TryReply & { url: string; fragment?: string; durationMs: number };

function lit(active: Active | null, phrase: Phrase) {
  return active?.only ? active.only === phrase.id
    : !!active && active.at >= phrase.startMs && active.at < phrase.endMs;
}

function mark(text: string, index: number, selected: boolean, current: boolean) {
  return <Fragment key={index}>{index ? " " : null}<span className={cn(
    (selected || current) && "rounded-sm bg-[#ffd0ab] dark:bg-orange-900",
    current && "underline decoration-primary decoration-2 underline-offset-2")}>{text}</span></Fragment>;
}

export function Script({ moment, instruction, active, latest, prompt }: Original & { latest?: Attempt; prompt?: boolean }) {
  if (latest?.heard) {
    return <>{latest.heard.trim().split(/\s+/).map((text, index) =>
      mark(text, index, !!latest.focus?.some(f => index >= f.start && index < f.end), false))}</>;
  }
  if (!instruction.spans?.length) return <>{moment.words}</>;
  return <>{instruction.spans.map((word, i) => {
    const parts = instruction.fragments?.filter(p => p.words && word.startMs < p.endMs && p.startMs < word.endMs);
    return mark(word.text, i, !!prompt && !!parts?.length, !!parts?.some(p => lit(active, p)));
  })}</>;
}

function PhraseReply({ phrase, playback, active, practice, direct }: {
  direct?: boolean;
  phrase: Phrase; playback: Playback; active: Active | null; practice: (phrase: Phrase) => void;
}) {
  const [options, setOptions] = useState(false);
  const comment = useId();
  const current = lit(active, phrase);
  return <div className={cn(WILLAB_CONTENT_RAIL, "space-y-1")} data-practice-phrase={phrase.id}
    aria-current={current || undefined}>
    <div className={cn("flex w-fit max-w-full items-center gap-1", current && "[&>button:first-child]:border-primary")}>
      <ClipButton playback={playback} clip={phrase} source={"part-" + phrase.id} only={phrase.id}
        label={phrase.words || "fragment"} describedBy={comment}>
        {phrase.words ? <span className="min-w-0 break-words pr-2 text-[15px]">“{phrase.words}”</span> : null}
      </ClipButton>
      {!direct && <button type="button" aria-expanded={options} aria-describedby={comment}
        aria-label={"More options for " + (phrase.words || "fragment")}
        onClick={() => setOptions(!options)} className="grid size-11 shrink-0 place-items-center text-muted-foreground">
        <Ellipsis className="size-4" aria-hidden />
      </button>}
    </div>
    {direct || options ? <button type="button" className="flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm"
      onClick={() => { setOptions(false); practice(phrase); }}><Mic className="size-4" aria-hidden />Practice</button> : null}
    <ConversationBubble className={cn("rounded-tl-md max-w-[95%]", current && "bg-orange-100 dark:bg-orange-950")}>
      <span id={comment}>{phrase.line}</span>
    </ConversationBubble>
  </div>;
}

export function OriginalFeedback({ moment, instruction, active, playback, practice }: Original & {
  playback: Playback; practice: (phrase: Phrase) => void;
}) {
  const [player, setPlayer] = useState<HTMLAudioElement | null>(null);
  const { position } = playback;
  const { startMs, endMs } = moment;
  useEffect(() => {
    if (!player) return;
    // Native timeupdate events can be farther apart than two phrase edges.
    // Wake at each saved edge and recheck the media clock after buffering.
    const edges = [...(instruction.fragments ?? []).flatMap(p => [p.startMs, p.endMs]), endMs]
      .sort((a, b) => a - b);
    let timer: number;
    let edge: number | undefined;
    const tick = () => {
      window.clearTimeout(timer);
      if (player.paused) return;
      const at = player.currentTime * 1000;
      const next = edges.find(ms => ms > at);
      if (next === undefined) {
        player.pause();
        player.currentTime = startMs / 1000;
        return;
      }
      if (edge !== next) position?.("original", { source: "original", at });
      edge = next;
      timer = window.setTimeout(tick, Math.max(8, next - at));
    };
    player.addEventListener("timeupdate", tick);
    tick();
    return () => {
      window.clearTimeout(timer);
      player.removeEventListener("timeupdate", tick);
      position?.("original", null);
    };
  }, [player, startMs, endMs, instruction.fragments, position]);
  return <div className="space-y-3">
    <ConversationBubble speaker className="w-fit max-w-[93%]">
      <Script moment={moment} active={active} instruction={instruction} />
      <div className="min-w-[min(14rem,100%)]"
        onPlayingCapture={event => setPlayer(event.target as HTMLAudioElement)}
        onPauseCapture={() => setPlayer(null)}
        onEndedCapture={() => setPlayer(null)}
        onErrorCapture={() => setPlayer(null)}>
        <WalkPlayer look="bare" label="whole moment" seed={moment.id} src={playback.url}
          startOffsetMs={moment.startMs} durationMs={moment.endMs - moment.startMs}
          onError={playback.failed} onPlayError={playback.failed} />
      </div>
    </ConversationBubble>
    {instruction.fragments?.length ? instruction.fragments.map(phrase =>
      <PhraseReply direct={instruction.fragmentOnly} key={phrase.id} phrase={phrase} playback={playback} active={active} practice={practice} />)
      : <ConversationBubble>{instruction.line}</ConversationBubble>}
  </div>;
}

export function PracticeExchange({ attempt }: { attempt: Attempt }) {
  return <div className="space-y-3">
    <ConversationBubble speaker className="w-fit max-w-[93%]">
      <p className="font-semibold">Your practice</p>
      {attempt.heard ? <p>{attempt.heard}</p> : null}
      <div className="min-w-[min(14rem,100%)]">
        <WalkPlayer look="bare" label="practice recording" seed={attempt.turn} src={attempt.url} durationMs={attempt.durationMs} />
      </div>
    </ConversationBubble>
    <ConversationBubble>{attempt.line}</ConversationBubble>
  </div>;
}
