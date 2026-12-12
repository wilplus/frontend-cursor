import { bffFetch } from "@/lib/api/bffFetch";

/* -------------------------------------------------------------------------- */
/*  practice — the limited chat's three calls (backend N790, N793).           */
/*  The moments, Will's line for one, and a try of at most 30 seconds. The    */
/*  backend never sends a cause, a label, a score or a measure.               */
/* -------------------------------------------------------------------------- */

export const TRY_MAX_MS = 30_000;

interface Passage {
  startMs: number;
  endMs: number;
  words: string;
}

export interface PracticeMoment {
  listenOnly?: boolean;
  example?: Passage;
  id: string;
  startMs: number;
  endMs: number;
  words: string;
}

export interface PracticeMoments {
  playbackUrl: string | null;
  moments: PracticeMoment[];
}

export interface TryReply {
  turn?: string;
  heard: string;
  line: string;
}

const root = (takeId: string) => `/api/v2/practice/takes/${encodeURIComponent(takeId)}/moments`;

export async function fetchPracticeMoments(takeId: string): Promise<PracticeMoments | null> {
  const reply = await bffFetch(root(takeId), { cache: "no-store" });
  if (reply.kind !== "response" || !reply.ok) return null;
  const body = reply.body as { playback?: { url?: unknown }; moments?: unknown } | null;
  const rows = Array.isArray(body?.moments) ? body.moments : [];
  return {
    playbackUrl: typeof body?.playback?.url === "string" ? body.playback.url : null,
    moments: rows.flatMap((row) => {
      const item = row as { id?: unknown; start_ms?: unknown; end_ms?: unknown; words?: unknown; fragments?: PracticeMoment[]; listenOnly?: boolean; example?: Passage };
      if (typeof item.id !== "string" || typeof item.start_ms !== "number" || typeof item.end_ms !== "number") return [];
      const fragments = Array.isArray(item.fragments) ? item.fragments.filter(f => typeof f.id === "string" && typeof f.words === "string" && typeof f.startMs === "number" && typeof f.endMs === "number") : [];
      const match = item.example;
      const example = match && typeof match.words === "string" && Number.isFinite(match.startMs)
        && Number.isFinite(match.endMs) && match.startMs >= 0 && match.endMs > match.startMs
        && (match.endMs <= item.start_ms || match.startMs >= item.end_ms) ? match : undefined;
      return [{ id: item.id, example, listenOnly: item.listenOnly === true, startMs: item.start_ms, endMs: item.end_ms, words: typeof item.words === "string" ? item.words : "" }, ...fragments];
    }),
  };
}

export async function practiseMoment(takeId: string, momentId: string): Promise<Pick<TryReply, "turn" | "line"> | null> {
  const reply = await bffFetch(`${root(takeId)}/${encodeURIComponent(momentId)}/practice`, {
    method: "POST", cache: "no-store", timeoutMs: 60_000, headers: { "Content-Type": "application/json" }, body: "{}",
  });
  if (reply.kind !== "response" || !reply.ok) return null;
  const line = (reply.body as { line?: unknown } | null)?.line;
  const turn = (reply.body as { turn?: unknown } | null)?.turn;
  return typeof line === "string" && line.trim() ? { line, turn: typeof turn === "string" ? turn : undefined } : null;
}

export async function sendTry(takeId: string, momentId: string, audio: Blob, durationMs: number, turn?: string): Promise<TryReply | null> {
  const form = new FormData();
  if (turn) form.append("turn", turn);
  const ext = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
  form.append("audio", audio, `try.${ext}`);
  form.append("duration_ms", String(Math.min(TRY_MAX_MS, Math.round(durationMs))));
  const reply = await bffFetch(`${root(takeId)}/${encodeURIComponent(momentId)}/try`, {
    method: "POST", cache: "no-store", timeoutMs: 60_000, body: form,
  });
  if (reply.kind !== "response" || !reply.ok) return null;
  const body = reply.body as { turn?: unknown; heard?: unknown; line?: unknown } | null;
  if (typeof body?.line !== "string" || !body.line.trim()) return null;
  return { turn: typeof body.turn === "string" ? body.turn : undefined, heard: typeof body.heard === "string" ? body.heard : "", line: body.line };
}
