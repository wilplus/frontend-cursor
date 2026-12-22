import { bffFetch, type BffRequest } from "@/lib/api/bffFetch";

/* The practice loop between a coach and their students (backend
   services/coach_takes.py and coach_practice.py). */

export type Playable = { id: string; url: string | null; created_at: string };
export type Prompt = { id: string | null; text: string };
export type VideoState = "none" | "preparing" | "ready" | "failed";
export type Fix = { id: string; title: string; video?: VideoState; video_url?: string | null };
export type Answer = "good" | "fix" | "better" | "not_yet";

export type StudentView = {
  role: "student";
  coach: { name: string };
  step: "record" | "waiting" | Answer;
  prompt: Prompt | null;
  take: Playable | null;
  before: Playable | null;
  fix: Fix | null;
};
export type PracticeNow = StudentView | { role: "coach" } | { role: null };

export type CoachStudent = {
  id: string;
  name: string;
  waiting: boolean;
  takes: number;
  last_at: string | null;
  last_answer: Answer | null;
};
export type CoachHome =
  | { open: false; name: string; kinds: { id: string; name: string }[] }
  | { open: true; name: string; path: string; students: CoachStudent[] };
export type Round = { prompt: string; answer: Answer; take: Playable | null; before: Playable | null; fix: Fix | null };
export type ToAnswer = { take: Playable; prompt: string; before: Playable | null; fix: Fix | null };
export type OneStudent = { id: string; name: string; waiting: ToAnswer | null; rounds: Round[] };

/** An answer from the server, or why there is none. */
export type Result<T> = { ok: true; data: T } | { ok: false; status: number; code: string };

async function call<T>(path: string, request: BffRequest = {}): Promise<Result<T>> {
  const result = await bffFetch(path, { cache: "no-store", ...request });
  if (result.kind === "unauthenticated") return { ok: false, status: 401, code: "UNAUTHENTICATED" };
  if (result.kind === "network") return { ok: false, status: 0, code: "NETWORK" };
  if (result.ok && result.body) return { ok: true, data: result.body as T };
  const code = (result.body as { code?: unknown } | null)?.code;
  return { ok: false, status: result.status, code: typeof code === "string" ? code : "UNKNOWN" };
}

const COACH = "/api/v2/coach";
const post = <T>(path: string, json: unknown = {}) => call<T>(path, { method: "POST", json });

export const practiceNow = () => call<PracticeNow>("/api/v2/practice");

function takeName(type: string): string {
  return /mp4|aac|m4a/.test(type) ? "take.mp4" : "take.webm";
}

export function sendTake(audio: Blob, promptId: string | null): Promise<Result<StudentView>> {
  const form = new FormData();
  form.append("audio", audio, takeName(audio.type));
  if (promptId) form.append("prompt_id", promptId);
  return call("/api/v2/practice/takes", { method: "POST", body: form });
}

export const coachHome = () => call<CoachHome>(COACH);
export const openRoom = (name: string, kind?: string) => post<{ open: true; name: string }>(COACH, { name, kind });
export const oneStudent = (id: string) => call<OneStudent>(`${COACH}/students/${id}`);
export const answerTake = (takeId: string, answer: Answer, fixId?: string) =>
  post<{ student_id: string }>(`${COACH}/takes/${takeId}/answer`, { answer, fix_id: fixId });

export const coachPrompts = () => call<{ prompts: Prompt[] }>(`${COACH}/prompts`);
export const addPrompt = (text: string) => post<{ prompts: Prompt[] }>(`${COACH}/prompts`, { text });
export const removePrompt = (id: string) => call<{ prompts: Prompt[] }>(`${COACH}/prompts/${id}`, { method: "DELETE" });

export const coachFixes = () => call<{ fixes: Fix[] }>(`${COACH}/fixes`);
export const oneFix = (id: string) => call<Fix>(`${COACH}/fixes/${id}`);
export const addFix = (title: string) => post<Fix>(`${COACH}/fixes`, { title });
export const removeFix = (id: string) => call<{ ok: true }>(`${COACH}/fixes/${id}`, { method: "DELETE" });

/** One request to the website carries at most about 4.5 MB. */
export const PART_BYTES = 4_000_000;
export const MAX_PARTS = 100;
const TRIES = 5;

async function sendPart(path: string, part: Blob, wait: (ms: number) => Promise<void>): Promise<Result<unknown>> {
  let last: Result<unknown> = { ok: false, status: 0, code: "NETWORK" };
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    if (attempt) await wait(1000 * 2 ** (attempt - 1));
    last = await call(path, { method: "PUT", body: part, headers: { "Content-Type": "application/octet-stream" } });
    if (last.ok || (last.status >= 400 && last.status < 500)) return last;
  }
  return last;
}

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Send a video in parts, trying a part again when the network drops. */
export async function sendVideo(
  fixId: string,
  file: Blob,
  onProgress: (share: number) => void,
  wait: (ms: number) => Promise<void> = pause,
): Promise<Result<unknown>> {
  const parts = Math.max(1, Math.ceil(file.size / PART_BYTES));
  if (parts > MAX_PARTS) return { ok: false, status: 400, code: "TOO_LONG" };
  const video = await post<{ id: string }>(`${COACH}/fixes/${fixId}/video`, { parts });
  if (!video.ok) return video;
  const path = `${COACH}/videos/${video.data.id}`;
  for (let n = 0; n < parts; n += 1) {
    const sent = await sendPart(`${path}/parts/${n}`, file.slice(n * PART_BYTES, (n + 1) * PART_BYTES), wait);
    if (!sent.ok) return sent;
    onProgress((n + 1) / parts);
  }
  return post(`${path}/done`);
}
