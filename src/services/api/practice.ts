import { bffFetch } from "@/lib/api/bffFetch";

export const TRY_MAX_MS = 30_000;

export interface PracticeMoment {
  listenOnly?: boolean;
  fragmentOnly?: boolean;
  eligibleParts?: { id: string; startMs: number; endMs: number }[];
  example?: { startMs: number; endMs: number; words: string };
  id: string;
  startMs: number;
  endMs: number;
  words: string;
}

export interface PracticeMoments {
  playbackUrl: string | null;
  moments: PracticeMoment[];
}

export type Phrase = PracticeMoment & { line: string };
export type Word = { startMs: number; endMs: number; text: string };
export type Focus = { start: number; end: number };
export type Instruction = { fragmentOnly?: boolean; line: string; turn: string; fragments?: Phrase[]; spans?: Word[] };
export type TryReply = { turn: string; heard: string; line: string; focus?: Focus[] };

const root = (takeId: string) => `/api/v2/practice/takes/${encodeURIComponent(takeId)}/moments`;
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object";
const rows = (items: unknown): Record<string, unknown>[] => Array.isArray(items) ? items.filter(object) : [];

function interval(start: unknown, end: unknown) {
  if (typeof start !== "number" || typeof end !== "number" || !Number.isSafeInteger(start)
    || !Number.isSafeInteger(end) || start < 0 || start >= end) return null;
  return { startMs: start, endMs: end };
}

export async function fetchPracticeMoments(takeId: string): Promise<PracticeMoments | null> {
  const reply = await bffFetch(root(takeId), { cache: "no-store" });
  if (reply.kind !== "response" || !reply.ok || !object(reply.body)) return null;
  const { playback, moments } = reply.body;
  return {
    playbackUrl: object(playback) && typeof playback.url === "string" ? playback.url : null,
    moments: rows(moments).flatMap(({ id, start_ms, end_ms, words, listenOnly, example, fragmentOnly, fragments }) => {
      const bounds = interval(start_ms, end_ms);
      if (!bounds || typeof id !== "string" || !id) return [];
      const item: PracticeMoment = { id, ...bounds, words: typeof words === "string" ? words : "" };
      if (listenOnly === true) item.listenOnly = true;
      if (fragmentOnly === true) {
        item.fragmentOnly = true;
        item.eligibleParts = rows(fragments).flatMap(({ id, startMs, endMs }) => {
          const part = interval(startMs, endMs);
          return typeof id === "string" && id && part && part.startMs >= bounds.startMs && part.endMs <= bounds.endMs
            ? [{ id, ...part }] : [];
        });
        if (!item.eligibleParts.length) item.listenOnly = true;
      }
      if (!item.listenOnly && !item.fragmentOnly && object(example) && typeof example.words === "string") {
        const match = interval(example.startMs, example.endMs);
        if (match && (match.endMs <= bounds.startMs || match.startMs >= bounds.endMs)) {
          item.example = { ...match, words: example.words };
        }
      }
      return [item];
    }),
  };
}

export async function practiseMoment(takeId: string, momentId: string): Promise<Instruction | null> {
  const reply = await bffFetch(`${root(takeId)}/${encodeURIComponent(momentId)}/practice`, {
    method: "POST", cache: "no-store", timeoutMs: 60_000, headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scope: "moment" }),
  });
  if (reply.kind !== "response" || !reply.ok || !object(reply.body)) return null;
  const { line, turn, fragments, spans, moment_id } = reply.body;
  if (moment_id !== momentId || typeof line !== "string" || !line.trim() || typeof turn !== "string" || !turn) return null;
  return {
    line, turn,
    ...(reply.body.fragmentOnly === true ? { fragmentOnly: true } : {}),
    fragments: rows(fragments).flatMap(({ id, startMs, endMs, words, line: comment }) => {
      const bounds = interval(startMs, endMs);
      if (!bounds || typeof id !== "string" || !id || typeof comment !== "string" || !comment.trim()) return [];
      return [{ id, ...bounds, words: typeof words === "string" ? words : "", line: comment }];
    }).sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs),
    spans: rows(spans).flatMap(({ startMs, endMs, text }) => {
      const bounds = interval(startMs, endMs);
      return bounds && typeof text === "string" ? [{ ...bounds, text }] : [];
    }),
  };
}

export async function sendTry(takeId: string, momentId: string, audio: Blob, durationMs: number,
  turn: string, fragment?: string): Promise<TryReply | null> {
  const form = new FormData();
  form.append("turn", turn);
  if (fragment) form.append("fragment", fragment);
  const ext = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
  form.append("audio", audio, `try.${ext}`);
  form.append("duration_ms", String(Math.min(TRY_MAX_MS, Math.round(durationMs))));
  const reply = await bffFetch(`${root(takeId)}/${encodeURIComponent(momentId)}/try`, {
    method: "POST", cache: "no-store", timeoutMs: 60_000, body: form,
  });
  if (reply.kind !== "response" || !reply.ok || !object(reply.body)) return null;
  const body = reply.body;
  if (body.moment_id !== momentId || typeof body.line !== "string" || !body.line.trim()
    || typeof body.turn !== "string" || !body.turn) return null;
  const focus = rows(body.focus).flatMap(({ start, end }) => interval(start, end)
    ? [{ start: Number(start), end: Number(end) }] : []);
  return { turn: body.turn, heard: typeof body.heard === "string" ? body.heard : "", line: body.line, focus };
}
