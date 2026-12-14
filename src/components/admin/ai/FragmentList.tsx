import { useState } from "react";
import { Check, Pause, Play } from "lucide-react";
import type { AiFragment } from "./aiPage";
import { MomentPlayer } from "./MomentPlayer";
import { causeLabel, fragmentStamp, type FragmentRange } from "./momentReview";
import type { useMomentAudio } from "./useMomentAudio";

export function relativeRange(part: Pick<AiFragment, "start_ms" | "end_ms">, offset: number): FragmentRange {
  return { from: (part.start_ms - offset) / 1000, to: (part.end_ms - offset) / 1000 };
}

// Start in the largest gap, but allow overlapping selections when the coach needs them.
export function nextRange(parts: AiFragment[], offset: number, duration: number) {
  let best = { from: 0, to: 0 };
  let start = 0;
  for (const { from, to } of [...parts.map((x) => relativeRange(x, offset)), { from: duration, to: duration }]) {
    if (from - start > best.to - best.from) best = { from: start, to: from };
    start = Math.max(start, to);
  }
  return best.to - best.from >= 0.2 ? best : { from: 0, to: duration };
}

type Props = {
  fragments: AiFragment[];
  player: ReturnType<typeof useMomentAudio>;
  duration: number;
  offset: number;
  checking: boolean;
  addedId?: string | null;
  onReconsider: () => void;
  onMarked: () => void;
  onEdit: (part?: AiFragment, range?: FragmentRange) => void;
  onUndo?: () => void;
  resume: boolean;
};

export function FragmentList({ fragments, player, offset, duration, checking, addedId, onReconsider, onMarked, onEdit, onUndo, resume }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const [solo, setSolo] = useState(false);
  const active = player.status === "loading" || player.status === "playing";
  const ranges = fragments.map(part => relativeRange(part, offset));
  const selected = fragments.find(item => item.id === picked);

  function seek(at: number) {
    setSolo(false);
    const index = ranges.findIndex(({from,to}) => from <= at && at < to);
    setPicked(fragments[index]?.id ?? null);
  }

  function listen(i: number) {
    const { from, to } = ranges[i];
    const part = fragments[i];
    if (solo && picked === part.id && active) {
      player.stop();
      setPicked(null);
      setSolo(false);
      return;
    }
    setPicked(part.id);
    setSolo(true);
    void player.play(from, to);
  }

  function secondary() {
    const style = "min-h-12 rounded-full border border-[#dad8d5] px-5 font-medium";
    if (selected) return <button type="button" className={style} onClick={() => onEdit(selected)}>Edit fragment</button>;
    if (onUndo) return <button type="button" className={style} onClick={onUndo}>Undo removal</button>;
    return <button type="button" className={style} onClick={() => onEdit()}>
      {resume ? "Resume fragment" : "Add fragment"}
    </button>;
  }

  function row(part: AiFragment, i: number) {
    const {from, to} = ranges[i];
    const pause = active && solo && picked === part.id;
    const time = fragmentStamp(from) + "–" + fragmentStamp(to);
    const shared = fragments.findIndex(item => item.intervention_id === part.intervention_id);
    return <div key={part.id} className="border-b border-[#dad8d5] py-3">
      <button type="button" aria-label={pause ? "Pause fragment" : "Play fragment " + (i+1)}
        aria-pressed={part.id === picked} onClick={() => listen(i)}
        className="flex min-h-11 w-full items-center gap-3 text-left aria-pressed:text-orange-700">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-neutral-100">
          {pause ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
        </span>
        <span className="min-w-0 flex-1 break-words">
          <span className="font-medium">{part.quote ? "“"+part.quote+"”" : time}</span>
          {part.quote && <span className="block text-sm tabular-nums text-neutral-500">{time}</span>}
        </span>
        {part.id === addedId && <Check role="img" aria-label="Fragment added" size={18} className="shrink-0 text-orange-600" />}
      </button>
      {!checking && <div className="ml-[52px]">
        <span className="text-sm text-neutral-500">{causeLabel(part.cause) ?? "Can’t tell"}</span>
        {part.comment && <p className="mt-1 whitespace-pre-wrap break-words">
          {part.intervention_id && shared < i ? "Shared with fragment " + (shared + 1) : part.comment}
        </p>}
      </div>}
    </div>;
  }

  return <section>
    <h1 className="text-[34px] font-semibold tracking-tight">{checking ? "Anything missed?" : "Fragments"}</h1>
    <MomentPlayer player={player} duration={duration} range={{ from: 0, to: duration }}
      marked={false} highlights={ranges} onSeek={seek} fragmentPlaying={solo}
      onSelect={selection => onEdit(undefined, selection)} />
    {fragments.map(row)}
    <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
      {secondary()}
      {!checking && <button type="button" className="h-12 px-2 font-medium" onClick={onReconsider}>Trembling?</button>}
      {checking && <button type="button" className="h-12 rounded-full bg-[#151515] px-5 font-medium text-white"
        aria-keyshortcuts={fragments.length ? "Meta+Enter" : undefined} onClick={onMarked}>{fragments.length ? "All marked" : "Trembling?"}</button>}
    </div>
  </section>;
}
