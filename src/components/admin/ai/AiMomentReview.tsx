"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { MomentPlayer } from "./MomentPlayer";
import { FragmentList, relativeRange, nextRange } from "./FragmentList";
import { assignCause, normalize, interventionIdFor, quote, replacePart, type Kind } from "./fragmentPlan";
import type { AiFragment, Scan, Review, Bounds, CauseCheckpoint, Proposal } from "./aiPage";
import { useMomentAudio, type MomentClip } from "./useMomentAudio";
export type { MomentClip } from "./useMomentAudio";
import {
  REVIEW_LABELS,
  cardHeading,
  cardWasEdited,
  cardsAfterEasierWord,

  causeLabel,
  openingCards,
  type FragmentRange,
  type KeptPair,
  type ReviewLabel,
  type WriterCard,
} from "./momentReview";

const ORANGE = "#CE5B2D";
const INK = "#151515";
const LINE = "#DAD8D5";
const MUTED = "#8A8682";
const PAUSE_MS = 400;

type View = "proposal" | "check" | "omit" | "question" | "fragment" | "label" | "comment" | "card" | "review";

const STEP: Record<View, number> = { proposal: 1, check: 1, omit: 1, question: 0, fragment: 1, label: 2, comment: 3, card: 3, review: 3 };

function Steps({ view }: { view: View }) {
  const current = STEP[view];
  return (
    <div className="flex gap-2.5" aria-hidden>
      {[0, 1, 2, 3].map((step) => (
        <span
          key={step}
          className="h-[3px] flex-1 rounded-full"
          style={{ background: step < current ? INK : step === current ? ORANGE : LINE }}
        />
      ))}
    </div>
  );
}

function restore(checkpoint: CauseCheckpoint | undefined, previous: AiFragment[], offset: number, duration: number) {
  const part = checkpoint?.fragments.find(x => x.id === checkpoint.current);
  const known = causeLabel(part?.cause ?? null);
  const saved = checkpoint?.single && part ? previous.find(p => p.id === part.id &&
    p.start_ms === part.start_ms && p.end_ms === part.end_ms && p.cause === part.cause) : undefined;
  const current = part && known && known !== "can't tell" ? assignCause(saved ? normalize(saved) : part, known) : null;
  const parts = checkpoint && !checkpoint.single ? checkpoint.fragments : previous.map(normalize);
  const view: View = current ? "label" : parts.length ? "review" : "question";
  return { parts, current, view, range: current ? relativeRange(current, offset) : { from: 0, to: duration } };
}

type GetProposal = (part: AiFragment) => Promise<Proposal | null>;
const manualOnly: GetProposal = async () => null;
const keyOf = (p: AiFragment, kind = p.kind) => JSON.stringify([p.id, p.start_ms, p.end_ms, p.cause, kind]);

export default function AiMomentReview(props: {
  onProposal?: GetProposal;
  checkpoint?: CauseCheckpoint;
  onConfirmCause?: (state: CauseCheckpoint) => Promise<boolean>;
  /** The moment picker's clip. The fragment opens on these bounds. */
  clip?: MomentClip;
  refreshUrl?: () => Promise<string | null>;
  fragments?: AiFragment[];
  review?: Review;
  firstAnswer?: Scan["answer"];
  onListen?: (answer: "yes" | "no", mark?: Bounds) => Promise<Scan>;
  onSave?: (fragments: AiFragment[], review: Review) => Promise<AiFragment[] | void>;
  onSkip?: () => Promise<void>;
  onNext?: () => Promise<void>;
  onExit?: () => void;
  onKept?: (pairs: KeptPair[]) => void;
}) {
  const { clip, onKept, onNext, onSave } = props;
  const offset = Math.round((clip?.start ?? 0) * 1000);
  const duration = Math.max(0.2, (clip?.end ?? 0.2) - (clip?.start ?? 0));
  const [startState] = useState(() => restore(props.checkpoint, props.fragments ?? [], offset, duration));
  const [parts, setParts] = useState(startState.parts);
  const [view, setView] = useState<View>(startState.view);
  const [range, setRange] = useState<FragmentRange>(startState.range);
  const [scan, setScan] = useState<Scan | null>(null);
  const [choices, setChoices] = useState<Review["choices"]>(props.checkpoint?.choices ?? props.review?.choices ?? {});
  const [at, setAt] = useState(0);
  const [current, setCurrent] = useState<AiFragment | null>(startState.current);
  const [single, setSingle] = useState(!!props.checkpoint?.single);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState<{ part: AiFragment; choices: Review["choices"] } | null>(null);
  const pending = useRef<AiFragment | null>(null);
  const notes = useRef(new Map<string, { draft: string; comment: string }>());
  const suggestions = useRef(new Map<string, string>());
  const [request, setRequest] = useState(() => startState.current && props.onProposal
    ? { part: startState.current, load: props.checkpoint?.can_propose === false ? manualOnly : props.onProposal } : null);
  const retry = useRef<AiFragment | null>(null);
  const player = useMomentAudio(clip, props.refreshUrl);
  const label = causeLabel(current?.cause ?? null);
  const editing = current?.id ?? null;
  const index = parts.findIndex(x => x.id === editing);
  const candidate = scan?.ranges[at];
  const bounds = { start_ms: offset + Math.round(range.from * 1000), end_ms: offset + Math.round(range.to * 1000) };
  const same = (x: Bounds) => x.start_ms === bounds.start_ms && x.end_ms === bounds.end_ms;
  const inRange = (x: Bounds) => relativeRange(x, offset);
  const placeholder = (where: Bounds): AiFragment => ({
    ...where, id: crypto.randomUUID(), cause: "", comment: "", quote: quote(scan, where),
  });

  const review = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    function confirmStep(event: KeyboardEvent) {
      if (event.key !== "Enter" || !event.metaKey || event.shiftKey || event.altKey || event.ctrlKey
          || event.isComposing || event.defaultPrevented) return;
      const panel = review.current;
      if (!panel || (event.target instanceof Element && event.target !== document.body
          && !panel.contains(event.target))) return;
      // Never let a focused secondary action (e.g. Skip) handle this chord.
      event.preventDefault();
      if (event.repeat || panel.disabled) return;
      panel.querySelector<HTMLButtonElement>('button[aria-keyshortcuts="Meta+Enter"]')?.click();
    }
    window.addEventListener("keydown", confirmStep);
    return () => window.removeEventListener("keydown", confirmStep);
  }, []);

  // Only the confirmed fragment can request wording. A restored checkpoint already
  // has that confirmation. Neither a reload nor a network retry writes it again.
  useEffect(() => {
    if (!request) return;
    let active = true;
    const { part, load } = request;
    async function fetchDraft() {
      if (!active) return;
      try {
        const proposal = await load(part);
        if (!active) return;
        for (const kind of ["coaching", "rephrase"] as const) {
          suggestions.current.set(keyOf(part, kind), proposal?.cards[kind] ?? "");
        }
        const kind = part.kind && part.kind !== "skip" ? part.kind : proposal?.kind ?? "coaching";
        const key = keyOf(part, kind);
        const draft = suggestions.current.get(key) ?? "";
        const note = notes.current.get(key) ?? (part.kind === kind
          ? { draft: part.draft ?? "", comment: part.comment } : { draft, comment: draft });
        retry.current = null;
        setCurrent({ ...part, kind, ...note });
        setView("comment");
      } catch {
        if (!active) return;
        retry.current = part;
        setError("Couldn’t save. Try again.");
      } finally {
        if (active) setRequest(null);
      }
    }
    void Promise.resolve().then(fetchDraft);
    return () => { active = false; };
  }, [request]);

  function go(next: View) {
    retry.current = null;
    setAddedId(null);
    player.stop();
    setError("");
    if (next === "question") setRange({ from: 0, to: duration });
    setView(next);
  }

  async function run(task: () => Promise<void>) {
    if (busy) return;
    player.stop();
    setAddedId(null);
    setBusy(true);
    setError("");
    try { await task(); }
    catch { setError("Couldn’t save. Try again."); }
    finally { setBusy(false); }
  }

  function proposal(plan: Scan, i: number) {
    const next = plan.ranges[i];
    if (!next) { go("check"); return; }
    const existing = parts.find(x => x.id === choices[next.id]);
    setAt(i);
    setCurrent(existing ?? null);
    setRange(inRange(existing ?? next));
    go("proposal");
  }

  async function persist(list: AiFragment[], records: Review["choices"], complete: boolean, advance = false) {
    const saved = await onSave?.(list, { choices: records, complete });
    setParts(saved ?? list);
    setChoices(records);
    pending.current = null;
    setRemoved(null);
    if (advance && onNext) await onNext();
    else go("review");
  }

  function begin(answer: "yes" | "no") {
    const start = (plan: Scan) => {
      setScan(plan);
      if (answer === "no") return persist([], choices, false, true);
      if (props.fragments?.length && parts.length) go("review");
      else if (parts.length) go("check");
      else if (plan.ranges.length && range.from === 0 && range.to === duration) proposal(plan, 0);
      else {
        // The server returns the original mark even after a timeout or reload.
        const mark = plan.mark;
        setCurrent(mark ? { ...mark, cause: "", comment: "", quote: quote(plan, mark) } : null);
        if (mark) setRange(inRange(mark));
        setSingle(false);
        go("fragment");
      }
    };
    if (!props.onListen) { void start({ answer, words: [], ranges: [] }); return; }
    const drawn = answer === "yes" && (range.from > 0 || range.to < duration);
    void run(async () => { await start(scan ?? await props.onListen!(answer, drawn ? bounds : undefined)); });
  }

  function choose(action: "accept" | "reject" | "skip") {
    if (!candidate || !scan) return;
    const rest = parts.filter(p => p.id !== choices[candidate.id]);
    let choice: string = action;
    if (action === "accept") {
      if (rest.some(same)) { setError("Already marked. Adjust the fragment."); return; }
      const part = current && same(current) ? current : placeholder(bounds);
      choice = part.id;
      setParts(replacePart(rest, part));
    } else setParts(rest);
    setChoices({ ...choices, [candidate.id]: choice });
    setRemoved(null);
    proposal(scan, at + 1);
  }

  function edit(part?: AiFragment, selection?: FragmentRange) {
    const open = () => {
      const draftPart = part ?? (selection ? null : pending.current);
      setSingle(view === "review");
      setCurrent(draftPart);
      setRange(selection ?? (draftPart ? inRange(draftPart) : nextRange(parts, offset, duration)));
      go("fragment");
    };
    if (scan || !props.onListen) open();
    else void run(async () => { setScan(await props.onListen!("yes")); open(); });
  }

  function tag(part: AiFragment, step: View = "label") {
    setRange(inRange(part));
    setCurrent(part);
    go(step);
  }

  function confirmFragment() {
    if (parts.some(x => x.id !== editing && same(x))) {
      setError("Already marked. Adjust the fragment."); return;
    }
    const part = current && same(current) ? current : { ...placeholder(bounds), id: editing ?? crypto.randomUUID() };
    if (single) tag(part);
    else {
      const list = replacePart(parts, part);
      setParts(list);
      pending.current = null;
      if (!parts.length && !scan?.ranges.length) tag(part);
      else go("check");
    }
    if (index < 0) setAddedId(part.id);
  }

  function pick(value: ReviewLabel) {
    if (!current) return;
    const selected = assignCause(current, value);
    setCurrent(selected);
    if (value === "hard word") confirmCause(selected);
  }

  function confirmCause(selected: AiFragment) {
    if (selected.cause === "can't tell") { apply("skip", selected); return; }
    const { onConfirmCause: save, onProposal: load } = props;
    if (!save) { go("comment"); return; }
    void run(async () => {
      const allowed = (retry.current && keyOf(retry.current) === keyOf(selected)) ||
        await save({ fragments: replacePart(parts, selected), current: selected.id, single, choices });
      if (load) setRequest({ part: selected, load: allowed ? load : manualOnly });
      else go("comment");
    });
  }

  function changeKind(kind: Kind) {
    if (!current) return;
    notes.current.set(keyOf(current), { draft: current.draft ?? "", comment: current.comment });
    const key = keyOf(current, kind);
    const draft = suggestions.current.get(key) ?? "";
    setCurrent({ ...current, kind, ...(notes.current.get(key) ?? { draft, comment: draft }) });
  }

  function apply(action: "use" | "skip", source = current) {
    if (!source) return;
    const part = { ...source, comment: source.comment.trim() };
    if (action === "skip") {
      part.kind = "skip"; part.comment = ""; part.intervention_id = undefined; part.draft = "";
    } else {
      if (!part.comment) return;
      part.intervention_id = interventionIdFor(parts, part);
    }
    const list = replacePart(parts, part);
    const next = list[index + 1];
    if (!single && next) { setParts(list); tag(next); return; }
    void run(() => persist(list, choices, single ? props.review?.complete ?? false : true, true));
  }

  function remove() {
    if (!current) return;
    const list = parts.filter(x => x.id !== current.id);
    const changed = Object.fromEntries(Object.entries(choices).map(([k,v]) => [k, v === current.id ? "reject" : v]));
    const undo = { part: current, choices };
    if (single && !list.length) { setParts([]); setChoices(changed); go("question"); }
    else if (single) void run(async () => { await persist(list, changed, !!props.review?.complete); setRemoved(undo); });
    else { setRemoved(undo); setParts(list); setChoices(changed); go("check"); }
  }

  function undoRemoval() {
    if (!removed) return;
    const list = replacePart(parts, removed.part);
    if (view === "review") void run(() => persist(list, removed.choices, !!props.review?.complete));
    else { setParts(list); setChoices(removed.choices); setRemoved(null); }
  }

  function backFromEdit() {
    if (view === "comment") go("label");
    else if (view === "label") {
      if (single || (!scan?.ranges.length && parts.length === 1)) go("fragment");
      else if (index > 0) tag(parts[index-1], parts[index-1].kind === "skip" ? "label" : "comment");
      else go("check");
    } else if (view === "fragment") {
      if (!parts.some(x => x.id === editing)) pending.current = current ?? placeholder(bounds);
      go(single ? "review" : parts.length || scan?.ranges.length ? "check" : "question");
    }
  }

  function back() {
    if (view === "card" && card) {
      if (pause.current) clearTimeout(pause.current);
      player.stop();
      cardDrafts.current.set(card.kind, draft);
      if (cardAt > 0) showCard(cards, cardAt - 1);
      else go("comment");
    } else if (view === "omit") go("proposal");
    else if (view === "comment" || view === "label" || view === "fragment") backFromEdit();
    else if (view === "proposal" && scan && at > 0) proposal(scan, at - 1);
    else if (view === "check" && scan?.ranges.length) proposal(scan, scan.ranges.length-1);
    else if (view === "proposal" || view === "check") go("question");
    else props.onExit?.();
  }
  const cardDrafts = useRef(new Map<WriterCard["kind"], string>());
  const cardOwner = useRef("");
  const [cards, setCards] = useState<WriterCard[]>([]);
  const [cardAt, setCardAt] = useState(0);
  const [draft, setDraft] = useState("");
  const [edited, setEdited] = useState(false);
  const pause = useRef<ReturnType<typeof setTimeout> | null>(null);
  const card = cards[cardAt];

  useEffect(() => () => {
    if (pause.current) clearTimeout(pause.current);
  }, []);

  const showCard = (list: WriterCard[], index: number) => {
    const next = list[index];
    setCards(list);
    setCardAt(index);
    const text = cardDrafts.current.get(next.kind) ?? next.text;
    setDraft(text);
    setEdited(cardWasEdited(next.kind, next.text, text));
    setView("card");
  };

  const openCards = () => {
    player.stop();
    if (!label || props.onProposal || !onKept) return;
    const owner = JSON.stringify([editing, label, range]);
    if (cardOwner.current !== owner) cardDrafts.current.clear();
    cardOwner.current = owner;
    showCard(openingCards(label), 0);
  };

  const typeCard = (value: string) => {
    setDraft(value);
    if (pause.current) clearTimeout(pause.current);
    const current = cards[cardAt];
    if (!current) return;
    pause.current = setTimeout(() => {
      setEdited(cardWasEdited(current.kind, current.text, value));
    }, PAUSE_MS);
  };

  const nextCard = () => {
    if (pause.current) clearTimeout(pause.current);
    const current = cards[cardAt];
    if (!current) return;
    player.stop();
    if (current.kind === "easier" && draft !== cardDrafts.current.get("easier")) {
      cardDrafts.current.delete("rephrase");
    }
    cardDrafts.current.set(current.kind, draft);
    const list = current.kind === "easier" ? [current, ...cardsAfterEasierWord(draft)] : cards;
    if (cardAt + 1 < list.length) {
      showCard(list, cardAt + 1);
      return;
    }
    onKept?.(list.flatMap(({ kind, text }) => {
      const value = cardDrafts.current.get(kind) ?? text;
      return cardWasEdited(kind, text, value) ? [{ heading: cardHeading(kind), text: value.trim() }] : [];
    }));
    go("comment");
  };

  const primary = "h-12 rounded-full bg-[#151515] px-5 font-medium text-white disabled:opacity-40";
  const pill = "min-h-12 flex-1 rounded-full border border-[#dad8d5] bg-white px-4 font-medium";
  const title = (text: string) => <h1 className="mt-7 text-[34px] font-semibold tracking-tight">{text}</h1>;
  const context = () => view === "proposal" || view === "omit" ? `Suggestion ${at + 1} of ${scan?.ranges.length}`
    : view === "label" || view === "comment" ? `Fragment ${index < 0 ? parts.length + 1 : index+1} of ${parts.length + (index < 0 ? 1 : 0)}`
    : null;
  function excerpt(trim = false) {
    const quoteText = quote(scan, bounds) ?? (current && same(current) ? current.quote : undefined);
    return <>
      <MomentPlayer player={player} duration={duration} range={range} marked onRange={trim ? setRange : undefined}/>
      {quoteText && <p className="mt-4 break-words text-center text-lg font-medium">“{quoteText}”</p>}
    </>;
  }
  const empty = !parts.length;
  const intervention = () => current && <>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          {title("Intervention")}<span className="text-sm text-neutral-500">{label}</span>
        </div>
        {excerpt()}
        <div className="mt-3 flex items-center justify-between border-t pt-4">
          <select aria-label="Intervention type" className="h-11 rounded-xl border bg-white px-3" value={current.kind === "rephrase" ? "rephrase" : "coaching"}
            onChange={event => event.target.value === "cards" ? openCards() : changeKind(event.target.value as Kind)}>
            <option value="coaching">Coaching</option><option value="rephrase">Rephrase</option>
            {label && onKept && !props.onProposal && <option value="cards">Writer cards</option>}
          </select>
          {current.comment.trim() !== current.draft && <span className="text-sm text-neutral-500">Edited</span>}
        </div>
        <textarea aria-label="Intervention text" maxLength={320} rows={3}
          className="mt-3 block w-full resize-y rounded-2xl border border-[#dad8d5] bg-white p-4 text-base"
          placeholder={current.kind === "rephrase" ? "Rephrase" : "What should the speaker try?"}
          value={current.comment} onChange={(e) => {
            notes.current.set(keyOf(current), { draft: current.draft ?? "", comment: e.target.value });
            setCurrent({...current,comment:e.target.value});
          }}/>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="h-11" onClick={() => apply("skip")}>Skip</button>
          <button type="button" className={primary} disabled={!current.comment.trim()} onClick={() => apply("use")}
            aria-keyshortcuts="Meta+Enter">
            {current.kind === "rephrase" ? "Use rephrase" : "Use coaching"}
          </button>
        </div>
      </>;
  function question() {
    const saved = scan?.answer ?? props.firstAnswer;
    return <>
        {title("🫨 Trembling?")}
        {saved && <p className="text-sm text-neutral-500">First answer · {saved === "yes" ? "Yes" : "No"}</p>}
        <MomentPlayer player={player} duration={duration} range={range} onRange={setRange} marked={false}/>
        <div className="mt-5 flex items-center gap-3">
          <button type="button" className={pill} onClick={() => begin("yes")}>🫨　Yes</button>
          <button type="button" className={pill} onClick={() => begin("no")}>😌　No</button>
          {props.onSkip && <button type="button" className="h-12 px-2 font-medium"
            onClick={() => void run(async () => { await props.onSkip!(); await onNext?.(); })}>Skip</button>}
        </div>
      </>;
  }
  const body = () => {
    switch (view) {
      case "question": return question();
      case "omit": return <>
        {title("Leave this out?")}{excerpt()}
        <div className="mt-5 flex gap-3">
          <button type="button" className={pill} onClick={() => choose("reject")}>Reject</button>
          <button type="button" className={pill} onClick={() => choose("skip")}>Skip</button>
        </div>
      </>;
      case "proposal": return <>
        {title("Tremble here?")}{excerpt(true)}
        <div className="mt-3 flex items-center gap-3">
          <button type="button" className={pill} aria-keyshortcuts="Meta+Enter" onClick={() => choose("accept")}>{candidate && same(candidate) ? "Accept" : "Save edit"}</button>
          <button type="button" className={pill} onClick={() => go("omit")}>Leave out</button>
        </div>
      </>;
      case "check":
      case "review": return (
        <FragmentList key={view} player={player} offset={offset} duration={duration} fragments={parts}
          onReconsider={() => go("question")} checking={view === "check"} onEdit={edit} addedId={addedId}
          onMarked={() => {
            if (empty) go("question");
            else { setSingle(false); tag(parts[0]); }
          }}
          resume={!!pending.current} onUndo={removed ? undoRemoval : undefined} />
      );
      case "fragment": return <>
        {title("Fragment")}{excerpt(true)}
        <div className="flex items-center justify-between gap-3">
          {index >= 0 && <button type="button" className="h-11" onClick={remove}>
            {single && parts.length === 1 ? "Mark as No" : "Remove fragment"}
          </button>}
          <button type="button" className={primary+" ml-auto"} data-confirm-fragment aria-keyshortcuts="Meta+Enter" onClick={confirmFragment}>Confirm fragment</button>
        </div>
      </>;
      case "label": return causeScreen();
      case "comment": return intervention();
    }
  };
  function causeScreen() {
    return <>
        {title("Cause")}{excerpt()}
        <div role="group" aria-label="Cause" className="mt-3 grid grid-cols-1 gap-2 min-[354px]:grid-cols-[1.16fr_1fr_1fr]">
          {REVIEW_LABELS.filter(value => value !== "can't tell").map(value => {
            const style = "grid min-h-12 cursor-pointer place-items-center whitespace-nowrap rounded-full border border-[#dad8d5] px-1 text-sm font-medium focus-within:ring-2 min-[450px]:text-base";
            if (value === "hard word") {
              return <button key={value} type="button" aria-pressed={value === label}
                className={style + " aria-pressed:border-orange-600 aria-pressed:bg-orange-50"}
                onClick={() => pick(value)}>{value}</button>;
            }
            return <label key={value} className={style + " relative has-[:checked]:border-orange-600 has-[:checked]:bg-orange-50"}>
              <input type="radio" name="cause" className="sr-only" checked={value === label} onChange={() => pick(value)} />
              {value}
            </label>;
          })}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" className="h-11" onClick={() => current && apply("skip", assignCause(current, null))}>Can’t tell</button>
          {current && label && label !== "hard word" &&
            <button type="button" className={primary} aria-keyshortcuts="Meta+Enter" onClick={() => confirmCause(current)}>Confirm label</button>}
        </div>
      </>;
  }
  return (
    <main className="mx-auto w-full max-w-[640px] px-5 pb-16 pt-6 text-[#151515]">
      <fieldset ref={review} disabled={busy || !!request} className="min-w-0">
        <div className="mb-5 flex items-center justify-between gap-4">
          <button type="button" onClick={back} className="flex h-11 items-center gap-2 font-medium">
            <ArrowLeft size={17} /> Back
          </button>
          {(busy || request) && <Loader2 aria-label="Saving" size={18} className="shrink-0 animate-spin text-orange-600" />}
          {context() && <span className="flex items-center gap-2 text-sm text-neutral-500">
            {addedId && view === "label" && <Check role="img" aria-label="Fragment added" size={18} className="text-orange-600" />}
            {context()}
          </span>}
        </div>
        {view !== "review" && <Steps view={view} />}
        {body()}
        {view === "card" && card ? (
          <section className="mt-8">
            <h1 className="m-0 text-[40px] font-semibold tracking-tight" style={{ color: INK }}>Rewrite</h1>
            <p className="m-0 mt-6 text-[15px]" style={{ color: INK }}>They said</p>
            <MomentPlayer player={player} duration={duration} range={range} marked />
            <label className="mt-6 block text-[15px]" style={{ color: INK }}>
              {cardHeading(card.kind)}
              <textarea
                data-card
                value={draft}
                rows={3}
                onChange={(event) => typeCard(event.target.value)}
                onFocus={(event) => {
                  if (draft === "none") event.currentTarget.select();
                }}
                className="mt-2 w-full resize-none rounded-2xl border bg-white px-4 py-3 text-[15px] outline-none"
                style={{ borderColor: LINE, color: draft === "none" ? MUTED : INK }}
              />
            </label>
            {edited ? (
              <p className="m-0 mt-2 text-sm" style={{ color: MUTED }}>Edited</p>
            ) : null}
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                data-next
                aria-keyshortcuts="Meta+Enter"
                onClick={nextCard}
                className="h-12 rounded-full px-6 text-[15px] font-medium text-white disabled:opacity-40"
                style={{ background: INK }}
              >
                Next
              </button>
            </div>
          </section>
        ) : null}
        {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
      </fieldset>
    </main>
  );
}
