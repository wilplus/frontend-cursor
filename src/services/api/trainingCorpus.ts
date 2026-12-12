import { getAuthToken } from "@/lib/api/auth-client";
import { bffFetch } from "@/lib/api/bffFetch";
import { uploadProxyBase } from "@/lib/api/uploadProxy";
import { MAX_UPLOAD_BYTES } from "@/components/willab/audioUploadValidation";
import {
  mapLearningExposureHandles,
  type LearningExposureHandle,
} from "@/services/api/learningExposures";
import type { ConfidenceChainBlindHandle } from "@/services/api/stateRatings";

/** Browser-visible backend base, mirroring `presentationExtract`. Empty =
 *  no public URL in this env, so everything goes through the BFF proxy. */
const PUBLIC_BACKEND_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  ""
).replace(/\/+$/, "");

/** The reason a real talk cannot be imported through the same-origin proxy.
 *
 *  Vercel caps a serverless function's REQUEST BODY at ~4.5 MB and it is not
 *  configurable below Enterprise. A 41-minute mp3 is ~40 MB, so the upload
 *  dies at the gateway with a bare 413 before a single byte reaches the BE —
 *  which is not a timeout, not a BE bug, and not something a retry can fix.
 *
 *  Exported so the message is one string rather than three that drift. */
export const OVER_PROXY_LIMIT_MESSAGE =
  "This file is too large to upload through the app (the limit is about 4.5 MB, and a talk of any length is far bigger). It has to reach the server directly — flagged to the backend as the blocker for real imports.";

/** True when the file cannot survive the proxy hop. Only consulted AFTER the
 *  direct-to-backend attempt has failed, because the direct path has no such
 *  cap and is where a real talk is supposed to go. */
export function exceedsProxyLimit(size: number): boolean {
  return size > MAX_UPLOAD_BYTES;
}

/* -------------------------------------------------------------------------- */
/*  trainingCorpus — the coach's corpus lane (2026-07-28)                      */
/*                                                                            */
/*  Import real human speech from outside the app, have it cut into pieces,    */
/*  and label each piece with the shared ternary instrument (yes / no /        */
/*  neutral, abstention separate). That corpus is what the confident-snippet   */
/*  recogniser trains on.                                                      */
/*                                                                            */
/*  COACH-ONLY, structurally (N4): this module is imported by exactly one      */
/*  surface, and trainingCorpusSeparation.test.ts enforces both directions —   */
/*  no user-lane file may import it, and it may not import the blind           */
/*  direction-labelling lane.                                                  */
/*                                                                            */
/*  The fences this lane exists inside:                                       */
/*                                                                            */
/*    N1 / BLIND COACH — the queue payload carries NO machine confidence read, */
/*      and this module adds none. There is no band, no score, nothing         */
/*      derivable from it. The composite picks WHO gets asked; the coach       */
/*      decides the answer. A visible hint would make every label a            */
/*      confirmation of the machine and the corpus circular.                   */
/*    N2 — the queue is band-shuffled server-side so position is not a tell.   */
/*      `fetchConfidenceQueue` returns it in payload order and nothing here    */
/*      sorts, groups or re-keys it.                                          */
/*    N3 — an ANSWER is required. The write goes through stateRatings'         */
/*      buildRatingBody, which refuses to construct a body without a real      */
/*      answer or an explicit abstention — a save that would fabricate a       */
/*      label the coach never gave cannot be built. (The 1–5 intensity grade   */
/*      was cut 2026-08-11; this module only READS the old grades back.)       */
/*                                                                            */
/*  Nothing here touches the normal user's upload path (FE-4): that lane is    */
/*  `POST /v2/lab/recordings` and is untouched — no stages, no tick UI.        */
/* -------------------------------------------------------------------------- */

/** The analysis ticks (N5) — coach-only, never on the user's record flow.
 *  `confidence` is always on: it produces the transcript, the pieces, the
 *  acoustics and the label queue, i.e. the corpus itself. The other two are
 *  expensive and irrelevant to training. */
export const STAGE_CONFIDENCE = "confidence";
export const OPTIONAL_STAGES = ["analytics", "ideal_text"] as const;
export type OptionalStage = (typeof OPTIONAL_STAGES)[number];

/** One-line reason per optional tick — the cost the coach is choosing. */
export const STAGE_COST: Record<OptionalStage, string> = {
  analytics: "The advice layers. ~16 model calls per file — only for training the advice model.",
  ideal_text: "The assembled ideal text. A user deliverable, not training data.",
};

/* -------------------------------- language -------------------------------- */

/** What the coach can tell the import the audio is in.
 *
 *  `""` is AUTO-DETECT and is the default: it sends NO language field, so the
 *  request is byte-identical to what shipped before this existed. That matters
 *  while the BE has not confirmed it reads the field — the picker cannot break
 *  an import that works today, and a coach who ignores it changes nothing.
 *
 *  Codes are ISO-639-1, which is what Whisper takes. The list is curated, not
 *  exhaustive: Whisper knows ~99 languages, and a 99-item menu would bury the
 *  two that matter. Anything missing is a one-line addition here. */
export const IMPORT_LANGUAGES: { code: string; label: string }[] = [
  { code: "", label: "Auto-detect" },
  { code: "pl", label: "Polish" },
  { code: "en", label: "English" },
  { code: "de", label: "German" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "uk", label: "Ukrainian" },
  { code: "it", label: "Italian" },
  { code: "pt", label: "Portuguese" },
  { code: "nl", label: "Dutch" },
  { code: "cs", label: "Czech" },
  { code: "sv", label: "Swedish" },
];

/** Code → the word a person reads. Used to show what an import actually ran
 *  as: "which language did this run as" is the first question anyone asks
 *  about a transcript that reads oddly. */
export function languageLabel(code: string | null): string {
  if (!code) return "";
  return IMPORT_LANGUAGES.find((l) => l.code === code)?.label ?? code;
}

const LANGUAGE_CODES = new Set(
  IMPORT_LANGUAGES.map((l) => l.code).filter((c) => c.length > 0)
);

/** Refuses anything not on the list rather than passing it through: an
 *  unrecognised code would either 400 upstream or, worse, be accepted and
 *  transcribe the talk as the wrong language. Auto-detect is the safe floor. */
export function normalizeLanguage(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const code = v.trim().toLowerCase();
  return LANGUAGE_CODES.has(code) ? code : null;
}

export interface ImportResult {
  sessionId: string;
  arcId: string;
  /** Pieces cut from the file. */
  snippetCount: number;
  /** Pieces queued for labelling. */
  queueCount: number;
  durationSec: number | null;
  speakerLabel: string | null;
  filename: string | null;
  /** The language the BE actually ran Whisper with, echoed back. Null means
   *  it auto-detected — which is itself the diagnosis when a transcript comes
   *  back in the wrong language. */
  language: string | null;
  /** The BE recognised the idempotency key and returned the ORIGINAL import
   *  instead of running a second analysis. A success, but not new work — and
   *  it must not read as one, or a coach re-importing a folder would believe
   *  thirty files were just processed. */
  duplicate: boolean;
}

/** Zero-piece reasons: the file was READ but nothing was cut. Distinct from a
 *  rejection (corrupt, too short) — nothing is wrong with the upload, so the
 *  screen shows these amber with the duration rather than red. */
const EMPTY_REASONS = new Set(["no_speech_detected", "no_candidates"]);

/** A failed import, with the BE's sentence kept verbatim: it explains a real
 *  content rejection in words worth showing, and inventing our own would hide
 *  which file to re-cut — or, on a zero-piece result, which knob to turn. */
export interface ImportFailure {
  ok: false;
  code: string | null;
  /** Machine reason, e.g. `NO_SPEECH_DETECTED`. NEVER rendered raw. */
  reason: string | null;
  /** The human sentence. `detail` in the current contract, `error` in the
   *  older one — both accepted so neither side has to deploy in lockstep. */
  error: string | null;
  /** Rides a zero-piece failure and is the whole diagnosis: a real length
   *  means the audio was read and transcription or cutting found nothing; a
   *  missing one means it was never decoded. */
  durationSec: number | null;
  /** The language the BE actually ran with, echoed back. */
  language: string | null;
  /** Read but empty, rather than rejected. Amber, not red. */
  empty: boolean;
  /** Present on a zero-piece result: the BE writes the session row anyway, so
   *  the attempt stays inspectable instead of living only in a response the
   *  coach already dismissed. */
  sessionId: string | null;
  /** On a rate-limit refusal (`RATE_LIMITED`, 429): how many seconds until
   *  the backend takes the next file. Null on every other failure. */
  retryAfterSec: number | null;
}

export type ImportOutcome = ({ ok: true } & ImportResult) | ImportFailure;

/** Both spellings of every field, because the two sides shipped different
 *  ones once already: the FE sent `idempotency_key` while the BE read
 *  `upload_idempotency_key`, so for a while the dedupe both sides believed in
 *  was not running at all. Reading a superset costs nothing and cannot drift. */
function mapFailure(body: Record<string, unknown> | null): ImportFailure {
  const reason = strOrNull(body?.reason);
  return {
    ok: false,
    code: strOrNull(body?.code),
    reason,
    error: strOrNull(body?.detail) ?? strOrNull(body?.error),
    durationSec: numOrNull(body?.duration_sec),
    language: strOrNull(body?.language),
    empty: reason !== null && EMPTY_REASONS.has(reason.toLowerCase()),
    sessionId: strOrNull(body?.session_id),
    retryAfterSec: numOrNull(body?.retry_after_seconds),
  };
}

function mapSuccess(body: Record<string, unknown>): { ok: true } & ImportResult {
  return {
    ok: true,
    sessionId: str(body.session_id),
    arcId: str(body.arc_id),
    snippetCount: count(body.snippet_count),
    queueCount: count(body.queue_count),
    durationSec: numOrNull(body.duration_sec),
    speakerLabel: strOrNull(body.speaker_label),
    filename: strOrNull(body.filename),
    language: strOrNull(body.language),
    duplicate: str(body.status).toLowerCase() === "duplicate",
  };
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}
function strOrNull(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}
function count(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0;
}
function numOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/* ---------------------------- idempotency key ----------------------------- */

/** Stable identity for ONE import attempt, so the BE can dedupe a retry.
 *
 *  The risk this exists for: the import runs Whisper inline for minutes, so a
 *  proxy/gateway timeout is likely on a long talk — and a timeout is NOT a
 *  failure. The BE very often finishes. The coach sees "failed", imports the
 *  same file again, and the corpus gets the same talk twice: labelled twice,
 *  training twice, with nothing on screen to say so. That is far worse than a
 *  failed upload, because it is invisible and it poisons the corpus.
 *
 *  So the key is DERIVED, not generated. A fresh uuid per attempt would be
 *  useless here — the retry is a NEW attempt by definition, and would get a
 *  new uuid and dedupe nothing. Deriving it from the file's identity plus the
 *  metadata it is being filed under means the same file re-picked from the
 *  same folder produces the same key, which is exactly the case that must
 *  collapse.
 *
 *  Identity is (name, size, lastModified) — not the file's CONTENT. Hashing
 *  the bytes would be stronger, but a folder of thirty 50MB talks would have
 *  to be read into memory twice, and name+size+mtime already identifies a
 *  file on disk to a degree this problem does not need to exceed. A rename
 *  therefore yields a new key; a re-import under a new topic or speaker does
 *  too, which is right — that is a deliberate second filing, not a retry. */
export async function importIdempotencyKey(input: {
  file: { name: string; size: number; lastModified: number };
  topic: string;
  speakerLabel?: string | null;
  language?: string | null;
}): Promise<string> {
  const seed = [
    input.file.name,
    String(input.file.size),
    String(input.file.lastModified),
    input.topic.trim(),
    (input.speakerLabel ?? "").trim(),
    // Language is PART OF THE KEY, and this is load-bearing rather than tidy.
    // The first thing a coach does after an import comes back empty is
    // re-import the same file with the language corrected. If the key ignored
    // language, that retry would be byte-identical to the failed English run,
    // a BE that dedupes would hand back the empty original, and the fix would
    // look like it did nothing. A different language is a different analysis.
    normalizeLanguage(input.language) ?? "",
  ].join("\u0000");

  // Hashed rather than sent raw so filenames do not end up in request logs.
  const subtle =
    typeof globalThis.crypto !== "undefined" ? globalThis.crypto.subtle : undefined;
  if (subtle) {
    try {
      const digest = await subtle.digest("SHA-256", new TextEncoder().encode(seed));
      return Array.from(new Uint8Array(digest))
        .slice(0, 16)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      // Fall through. A key we could not hash must never cost an upload.
    }
  }
  // Non-secure context (no subtle crypto): a deterministic non-crypto hash.
  // Weaker against collision, but this is a dedupe key, not a secret — and
  // being deterministic is the only property that actually matters.
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < seed.length; i++) {
    h1 = Math.imul(h1 ^ seed.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 + seed.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
}

/** Import ONE file. One request per file is the contract, deliberately: a
 *  batch would block for minutes or need a job queue, while per-file requests
 *  give real progress and per-file failures. Callers fire a folder
 *  SEQUENTIALLY — the analysis is CPU-heavy and parallel mostly times out. */
export async function importTrainingAudio(input: {
  file: File;
  topic: string;
  speakerLabel?: string | null;
  userId?: string | null;
  note?: string | null;
  /** ISO-639-1, or null/"" for auto-detect (the field is then omitted). */
  language?: string | null;
  /** `female` | `male` | `prefer_not_to_say`. Omitted when not stated. */
  /** `confidence` is added here and cannot be omitted by a caller. */
  optionalStages?: OptionalStage[];
  queuePerBand?: number | null;
  signal?: AbortSignal;
  /** Fires once the BE has accepted the upload and named the session, before
   *  the analysis finishes — lets the screen say "analysing" against a real
   *  id rather than a spinner with nothing behind it. */
  onAccepted?: (sessionId: string) => void;
}): Promise<ImportOutcome> {
  const token = await getAuthToken();
  if (!token) return emptyFailure();
  const language = normalizeLanguage(input.language);
  const form = new FormData();
  form.append("audio_file", input.file);
  form.append("topic", input.topic);
  // OMITTED on auto-detect, not sent empty. Two reasons: an empty string is a
  // value a strict parser can reject, and leaving it out keeps the default
  // request byte-identical to what worked before the field existed — so the
  // picker cannot break an import for a coach who never touches it.
  if (language) form.append("language", language);
  // Sent as a form field rather than a header: the BFF re-emits this FormData
  // verbatim, so a field needs no proxy change, and every other import
  // parameter already travels this way.
  const key = await importIdempotencyKey({
    file: input.file,
    topic: input.topic,
    speakerLabel: input.speakerLabel,
    language,
  });
  // BOTH spellings, same value. The FE sent `idempotency_key` while the BE
  // read `upload_idempotency_key`, so for a stretch every key was dropped on
  // the floor and the duplicate protection both sides believed in was not
  // running at all — invisibly, because nothing about a silently-ignored field
  // looks wrong. The BE now accepts both; sending both means neither side can
  // reintroduce the mismatch by renaming one of them.
  form.append("idempotency_key", key);
  form.append("upload_idempotency_key", key);
  if (input.speakerLabel) form.append("speaker_label", input.speakerLabel);
  if (input.userId) form.append("user_id", input.userId);
  if (input.note) form.append("note", input.note);
  // The confidence stage is prepended, never taken from the caller — it is
  // what produces the corpus, so it is not the UI's to turn off.
  form.append(
    "stages",
    [STAGE_CONFIDENCE, ...(input.optionalStages ?? [])].join(",")
  );
  if (input.queuePerBand != null) {
    form.append("queue_per_band", String(input.queuePerBand));
  }

  // DIRECT to the backend first, deliberately bypassing the same-origin proxy:
  // that hop caps request bodies at ~4.5 MB on Vercel, which 413s every real
  // talk before a byte reaches the BE. The same pattern the deck upload uses.
  // A non-safelisted header forces a PREFLIGHT, so a BE without CORS fails
  // instantly rather than uploading 40 MB and only then being blocked on the
  // read — the difference between a fast fallback and a wasted upload.
  const post = (url: string) =>
    fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "X-Requested-With": "willab",
      },
      body: form,
      cache: "no-store",
      signal: input.signal,
    });

  let res: Response | null = null;
  // Direct-lane preference: the Cloudflare upload proxy (no Vercel body/time
  // ceilings, and it also carries the auth header) beats a bare public
  // backend URL, which beats the size-capped BFF fallback below.
  const directBases = [uploadProxyBase(), PUBLIC_BACKEND_URL].filter(Boolean);
  for (const base of directBases) {
    try {
      res = await post(`${base}/v2/coach/training-imports`);
      break;
    } catch {
      res = null; // CORS, DNS, offline — try the next lane.
    }
  }
  if (!res) {
    // The fallback cannot carry a real talk. Saying so beats uploading 40 MB
    // to be told 413 by a gateway, and beats "Try again" — which is a lie,
    // because no number of retries moves a platform limit.
    if (exceedsProxyLimit(input.file.size)) {
      return {
        ...emptyFailure(),
        code: "FILE_TOO_LARGE_FOR_PROXY",
        error: OVER_PROXY_LIMIT_MESSAGE,
      };
    }
    try {
      res = await post("/api/v2/coach/training-imports");
    } catch {
      return emptyFailure();
    }
  }
  if (res.status === 413) {
    // Whichever hop rejected it, a 413 is a size limit and never a transient.
    return {
      ...emptyFailure(),
      code: "FILE_TOO_LARGE",
      error: OVER_PROXY_LIMIT_MESSAGE,
    };
  }
  const body = (await res.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!res.ok || !body) return mapFailure(body);
  // Terminal already? The BE returns 202 + a session id and the analysis runs
  // on, but a duplicate, a validation refusal and a zero-piece result all come
  // back complete. Deciding by SHAPE rather than by status code means neither
  // an older synchronous BE nor a newer async one needs the FE to be redeployed.
  const decided = terminalOutcome(body);
  if (decided) return decided;
  const sessionId = str(body.session_id);
  if (!sessionId) {
    // Neither finished nor pollable. Refusing to guess: reporting success here
    // would put a phantom row on screen for an import that may never exist.
    return mapFailure(body);
  }
  input.onAccepted?.(sessionId);
  return awaitImport(sessionId, token, input.signal);
}

/** Statuses that mean the analysis is over, in every spelling either side has
 *  used. Unknown values are treated as STILL RUNNING on purpose: polling a
 *  little longer costs a request, while calling an unfinished import finished
 *  reports a queue the coach cannot open. */
const DONE_STATUS = new Set(["complete", "completed", "done", "ready", "succeeded"]);
const FAILED_STATUS = new Set(["failed", "error", "errored", "cancelled", "canceled"]);

/** Reads a payload as a finished import, or null if it is still working.
 *  Exported for the tests — this is the whole async contract in one function. */
export function terminalOutcome(
  body: Record<string, unknown> | null
): ImportOutcome | null {
  if (!body) return null;
  if (body.ok === false) return mapFailure(body);
  const status = str(body.status || body.analysis_state).toLowerCase();
  if (FAILED_STATUS.has(status)) return mapFailure(body);
  if (status === "duplicate" || DONE_STATUS.has(status)) return mapSuccess(body);
  if (body.ok === true && status === "") {
    // `ok: true` with no status is the OLD synchronous shape, which always
    // carried counts. Without a count this is an acknowledgement, not a
    // result — and reading a bare `{ok, session_id}` as finished would render
    // it as a zero-piece import, i.e. announce a failure that never happened.
    return "snippet_count" in body || "queue_count" in body
      ? mapSuccess(body)
      : null;
  }
  return null;
}

/* -------------------------- waiting for the result ------------------------- */

/** Backed off rather than fixed. A short clip can be done in a second, so
 *  asking quickly at first keeps small imports feeling immediate; a 45-minute
 *  talk transcribes for minutes, and hammering a status endpoint for all of it
 *  buys nothing. The budget exists only so a BE that never reaches a terminal
 *  state cannot leave a row spinning forever. */
const POLL_BUDGET_MS = 30 * 60 * 1000;
function pollDelay(attempt: number): number {
  if (attempt === 0) return 1000;
  if (attempt === 1) return 2000;
  return attempt < 6 ? 4000 : 8000;
}

/** Poll until the import finishes. A network blip is NOT a failure — the
 *  analysis is still running server-side — so a failed poll waits and asks
 *  again rather than reporting an import dead that is about to succeed. */
export async function awaitImport(
  sessionId: string,
  token: string | null,
  signal?: AbortSignal
): Promise<ImportOutcome> {
  const deadline = Date.now() + POLL_BUDGET_MS;
  for (let attempt = 0; ; attempt++) {
    await sleep(pollDelay(attempt), signal);
    if (signal?.aborted) {
      return { ...emptyFailure(), sessionId, error: null };
    }
    let res: Response;
    try {
      res = await fetch(
        `/api/v2/coach/training-imports/${encodeURIComponent(sessionId)}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : undefined, cache: "no-store", signal }
      );
    } catch {
      if (Date.now() > deadline) break;
      continue;
    }
    const body = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (res.ok && body) {
      const decided = terminalOutcome(body);
      if (decided) return decided;
    } else if (res.status >= 400 && res.status !== 404 && res.status < 500) {
      // A 4xx that is not "not yet" is the BE refusing, not a hiccup.
      return { ...mapFailure(body), sessionId };
    }
    if (Date.now() > deadline) break;
  }
  return {
    ...emptyFailure(),
    sessionId,
    code: "IMPORT_TIMED_OUT",
    error:
      "Still analysing after 30 minutes. The import may still finish — check the list below before importing it again.",
  };
}

function emptyFailure(): ImportFailure {
  return {
    ok: false,
    code: null,
    reason: null,
    error: null,
    durationSec: null,
    language: null,
    empty: false,
    sessionId: null,
    retryAfterSec: null,
  };
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      resolve();
    }, { once: true });
  });
}

/* --------------------------------- index ---------------------------------- */

export interface TrainingImport {
  sessionId: string;
  arcId: string | null;
  topic: string;
  speakerLabel: string | null;
  createdAt: string | null;
  /** `running` | `done` | `failed`. Normalised from the BE's `status` or
   *  `analysis_state`, and defaulted to `done` when NEITHER is present: an
   *  older payload that predates the field must keep opening, not become an
   *  index of rows that all claim to be working. */
  state: "running" | "done" | "failed";
  /** Pieces waiting to be labelled, when the BE knows. Null on an older
   *  payload — which is why the row says nothing rather than "0 to label". */
  queueCount: number | null;
  /** Why a failed import failed, in the BE's words. */
  detail: string | null;
  /** What the run actually used, when the list carries it. Null = auto-detect
   *  (or an older payload that does not send it) — and on a row whose
   *  transcript reads oddly, that null is itself the answer. */
  language: string | null;
  /** Topic and language both set (coach panel lock, the training corpus set-up;
   *  backend `setup_complete`). An unfinished import serves no moments and
   *  opens its set-up first. True when an older payload does not send it. */
  setupComplete: boolean;
  /** Pieces this coach's corpus already labelled, when the list carries it. */
  labelledCount: number | null;
  /** Archived (hidden from the index) at this time, when the list carries it. */
  archivedAt: string | null;
}

export function mapTrainingImport(raw: unknown): TrainingImport | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const sessionId = str(r.session_id);
  // No session id = no labelling queue to open, so the row is a dead end.
  if (!sessionId) return null;
  const status = str(r.status || r.analysis_state).toLowerCase();
  return {
    sessionId,
    arcId: strOrNull(r.arc_id),
    topic: str(r.topic),
    speakerLabel: strOrNull(r.speaker_label),
    createdAt: strOrNull(r.created_at),
    state: FAILED_STATUS.has(status)
      ? "failed"
      : status === "" || DONE_STATUS.has(status)
        ? "done"
        : "running",
    queueCount: numOrNull(r.queue_count),
    detail: strOrNull(r.detail) ?? strOrNull(r.analysis_error) ?? strOrNull(r.error),
    language: strOrNull(r.language),
    setupComplete: r.setup_complete !== false,
    labelledCount: numOrNull(r.labelled_count),
    archivedAt: strOrNull(r.archived_at),
  };
}

/** The corpus index. Soft-fails to null (the screen shows a retry line);
 *  an empty list is a valid state, not an error. */
export async function fetchTrainingImports(
  userId?: string | null,
  options: { includeArchived?: boolean } = {},
): Promise<TrainingImport[] | null> {
  const params = new URLSearchParams();
  if (userId) params.set("user_id", userId);
  if (options.includeArchived) params.set("include_archived", "1");
  return (await readImports(params))?.imports ?? null;
}

/** How many imports one step of the coach panel's list reads (N100). */
export const IMPORTS_STEP = 50;

/** One step of the corpus index (founder 2026-10-21, N100): `limit` imports
 *  from `offset`, newest first, and where the next step starts: null after
 *  the last, or from a backend that reads the list whole. Null when it could
 *  not be read. */
export async function fetchTrainingImportsPage(
  offset: number,
  limit: number = IMPORTS_STEP,
): Promise<{ imports: TrainingImport[]; nextOffset: number | null } | null> {
  return readImports(new URLSearchParams({ limit: String(limit), offset: String(offset) }));
}

async function readImports(
  params: URLSearchParams,
): Promise<{ imports: TrainingImport[]; nextOffset: number | null } | null> {
  const qs = params.size > 0 ? `?${params.toString()}` : "";
  const result = await bffFetch(`/api/v2/coach/training-imports${qs}`, {
    cache: "no-store",
  });
  if (result.kind !== "response" || !result.ok) return null;
  const body = result.body as Record<string, unknown> | null;
  if (!body || !Array.isArray(body.imports)) return null;
  const from = Number(params.get("offset") ?? 0);
  // A next step only ever moves on: anything else ends the list rather than
  // reading the same step again.
  const next = typeof body.next_offset === "number" && body.next_offset > from ? body.next_offset : null;
  return {
    imports: body.imports.map(mapTrainingImport).filter((i): i is TrainingImport => i !== null),
    nextOffset: next,
  };
}

/* ------------------------------ the queue --------------------------------- */

/** The coach's own prior call on a piece. New rows use the explicit v2
 *  five-state instrument; unrateable remains read compatibility for v1. */
export interface ConfidenceLabel {
  value:
    | "yes"
    | "in_between"
    | "no"
    | "not_sure"
    | "audio_unclear"
    | null;
  /** The rater couldn't judge (bad audio) — an abstention, not an answer. */
  unrateable: boolean;
  /** Legacy binary mirror (yes→true, no→false, neutral/abstained→null) —
   *  kept for older readers while they migrate to `value`. */
  confident: boolean | null;
  /** Historical 1–5 grade, READ-ONLY: the intensity row was cut 2026-08-11
   *  (founder: pure ternary for the MVP). Rows graded before the cut keep
   *  their number so the stored data stays faithful; new saves never write
   *  one. */
  intensity: number | null;
  /** The coach's own aside — "hard to call", "background noise". Kept so a
   *  saved note re-renders when the coach steps back to a piece, rather than
   *  looking as if it never saved. */
  note: string | null;
}

export interface QueuePiece {
  /** Review-act identity: the globally unique snippet, which is also where
   * the label PUT goes. */
  reviewActId: string;
  snippetId: string;
  transcript: string;
  /* No audio here: a queue row carries nothing playable. Its clip is asked
   * for separately, by snippet, through `fetchCorpusClipPlayback`. */
  label: ConfidenceLabel | null;
  reReview: boolean;
  learningExposures: LearningExposureHandle[];
  /** The legacy card's handle on the canonical confidence chain (Q2), only
   * while the writer state is founder_canary. Identifiers only. */
  mlc2BlindReview: ConfidenceChainBlindHandle | null;
}

const OPAQUE_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface ConfidenceQueue {
  sessionId: string;
  /** Payload order, preserved (N2). */
  queue: QueuePiece[];
}

export interface ConfidenceQueueFailure {
  ok: false;
  status: number;
  code: string | null;
  error: string;
  language: string | null;
}

export type ConfidenceQueueResult =
  | { ok: true; queue: ConfidenceQueue }
  | ConfidenceQueueFailure;

/** Bounds of the RETIRED 1–5 grade (cut 2026-08-11) — kept, un-exported,
 *  because old rows still carry grades and reading them faithfully still
 *  means dropping anything out of range rather than clamping it: a clamped
 *  9 would silently become a 5 the coach never picked. */
const INTENSITY_MIN = 1;
const INTENSITY_MAX = 5;

function pickIntensity(v: unknown): number | null {
  return typeof v === "number" &&
    Number.isInteger(v) &&
    v >= INTENSITY_MIN &&
    v <= INTENSITY_MAX
    ? v
    : null;
}

function pickLabel(raw: unknown): ConfidenceLabel | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  // V2 values are read without coercion. Legacy neutral (v1's IDK) maps to
  // not_sure so the current UI can display it without calling it a middle.
  const value =
    r.value === "yes" ||
    r.value === "in_between" ||
    r.value === "no" ||
    r.value === "not_sure" ||
    r.value === "audio_unclear"
      ? r.value
      : r.value === "neutral"
        ? ("not_sure" as const)
      : typeof r.confident === "boolean"
        ? r.confident
          ? ("yes" as const)
          : ("no" as const)
        : null;
  const unrateable = r.unrateable === true;
  if (value === null && !unrateable) return null;
  return {
    value,
    unrateable,
    confident: value === "yes" ? true : value === "no" ? false : null,
    intensity: pickIntensity(r.intensity),
    note: strOrNull(r.note),
  };
}

/** Four identifiers or nothing: a partial or malformed handle is no handle. */
export function mapConfidenceChainHandle(
  raw: unknown,
): ConfidenceChainBlindHandle | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const ids = ["review_assignment_id", "presentation_id", "acknowledgement_token"];
  if (!ids.every((key) => OPAQUE_ID.test(str(r[key])))) return null;
  if (!/^[0-9a-f]{64}$/.test(str(r.visible_payload_sha256))) return null;
  return {
    reviewAssignmentId: str(r.review_assignment_id),
    presentationId: str(r.presentation_id),
    acknowledgementToken: str(r.acknowledgement_token),
    visiblePayloadSha256: str(r.visible_payload_sha256),
  };
}

export function mapQueuePiece(raw: unknown): QueuePiece | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const snippetId = str(r.snippet_id);
  const transcript = str(r.transcript);
  // No id = the label PUT has nowhere to go, and no clip can be asked for.
  // Any media URL or timing a row might carry is ignored: the clip comes only
  // from the coach-only playback route, by snippet (fetchCorpusClipPlayback).
  if (!snippetId) return null;
  return {
    reviewActId: snippetId,
    snippetId,
    transcript,
    label: pickLabel(r.label),
    reReview: r.re_review === true,
    learningExposures: mapLearningExposureHandles(r.learning_exposures),
    mlc2BlindReview: mapConfidenceChainHandle(r.mlc2_blind_review),
  };
}

export function mapConfidenceQueue(raw: unknown): ConfidenceQueue | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.queue)) return null;
  return {
    sessionId: str(r.session_id),
    // Payload order kept verbatim (N2): the queue is band-shuffled so that
    // position is not a tell, and re-sorting here would rebuild the tell.
    queue: r.queue.map(mapQueuePiece).filter((p): p is QueuePiece => p !== null),
  };
}

export async function fetchConfidenceQueueResult(
  sessionId: string
): Promise<ConfidenceQueueResult> {
  const result = await bffFetch(
    `/api/v2/coach/sessions/${encodeURIComponent(sessionId)}/confidence-queue`,
    { cache: "no-store" }
  );
  if (result.kind === "unauthenticated") {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHENTICATED",
      error: "Not authenticated",
      language: null,
    };
  }
  if (result.kind === "network") {
    return {
      ok: false,
      status: 0,
      code: "NETWORK_ERROR",
      error: "Labelling queue unavailable.",
      language: null,
    };
  }
  const body = result.body;
  if (!result.ok) {
    const failure = body && typeof body === "object"
      ? body as Record<string, unknown>
      : {};
    return {
      ok: false,
      status: result.status,
      code: strOrNull(failure.code),
      error: str(failure.error) || "Labelling queue unavailable.",
      language: strOrNull(failure.language),
    };
  }
  const queue = mapConfidenceQueue(body);
  return queue
    ? { ok: true, queue }
    : {
        ok: false,
        status: result.status,
        code: "INVALID_QUEUE_RESPONSE",
        error: "Labelling queue returned an invalid response.",
        language: null,
      };
}

export async function fetchConfidenceQueue(
  sessionId: string
): Promise<ConfidenceQueue | null> {
  const result = await fetchConfidenceQueueResult(sessionId);
  return result.ok ? result.queue : null;
}

/** A queue row as the coach panel's blind Judge holds it: ids, the label,
 *  the blind handles and nothing about the moment. No `transcript` field at
 *  all, so no screen can draw a piece's words before (or after) the label
 *  (coach panel lock: nothing about the moment before the answer is saved;
 *  BLIND COACH, N1). */
export type BlindQueuePiece = Omit<QueuePiece, "transcript">;

export interface BlindConfidenceQueue {
  sessionId: string;
  /** Payload order, preserved (N2). */
  queue: BlindQueuePiece[];
}

/** Pure: a row without its words. */
export function blindPiece(piece: QueuePiece): BlindQueuePiece {
  return {
    reviewActId: piece.reviewActId,
    snippetId: piece.snippetId,
    label: piece.label,
    reReview: piece.reReview,
    learningExposures: piece.learningExposures,
    mlc2BlindReview: piece.mlc2BlindReview,
  };
}

/** The labelling queue for the panel's blind Judge: audio is asked for by
 *  snippet elsewhere; the words never enter the panel's state. */
export async function fetchBlindConfidenceQueue(
  sessionId: string
): Promise<BlindConfidenceQueue | null> {
  const queue = await fetchConfidenceQueue(sessionId);
  return queue ? { sessionId: queue.sessionId, queue: queue.queue.map(blindPiece) } : null;
}

/** A clip of the mixed round (N101): the blind piece and the topic of its
 *  import, the label the judging screen already shows. Nothing else. */
export type MixedQueuePiece = BlindQueuePiece & { topic: string };

/** The next round of the training corpus judged mixed (founder 2026-10-21,
 *  N101): clips across imports, never one speaker twice in a row, the
 *  machine's reads in equal measure, in a blind order kept as it came (N2).
 *  `start` is the import the coach opened, whose clip comes first. Null when
 *  it could not be read; an empty round: nothing left to judge. */
export async function fetchMixedCorpusQueue(
  start?: string | null,
): Promise<MixedQueuePiece[] | null> {
  const qs = start ? `?start=${encodeURIComponent(start)}` : "";
  const result = await bffFetch(`/api/v2/coach/corpus/mixed-queue${qs}`, { cache: "no-store" });
  if (result.kind !== "response" || !result.ok) return null;
  const queue = mapConfidenceQueue(result.body);
  if (!queue) return null;
  const rows = ((result.body as { queue?: unknown[] }).queue ?? []) as Record<string, unknown>[];
  const topics = new Map(rows.map((r) => [str(r.snippet_id), str(r.topic)]));
  return queue.queue.map((piece) => ({ ...blindPiece(piece), topic: topics.get(piece.snippetId) ?? "" }));
}

/* ---------------------------- a row's playback ----------------------------
 * GET /api/v2/coach/corpus/clips/<snippet_id>/playback (coach/admin only).
 * The backend answers a short-lived signed URL to the import's PARENT
 * recording and the window to play from it. Nothing here is ever rendered:
 * the URL goes to the player's <audio>, the window to its clamp (AC-9, N1).
 * Failures keep their status and code; only the rater-language refusals
 * (409/428, as on the queue and the label) carry the backend's own sentence
 * forward for the screen. */

export interface CorpusClipPlayback {
  url: string;
  startOffsetMs: number;
  durationMs: number;
  /** How long the signed URL lives, in seconds (900 today). */
  expiresInS: number;
}

export type CorpusClipPlaybackResult =
  | { ok: true; clip: CorpusClipPlayback }
  | {
      ok: false;
      status: number;
      code: string | null;
      error: string | null;
      language: string | null;
    };

/** The codes the route documents, for a body that came back without one. */
const PLAYBACK_STATUS_CODES: Record<number, string> = {
  400: "INVALID_INPUT",
  401: "UNAUTHENTICATED",
  404: "NOT_FOUND",
  410: "PHASE2_DISABLED",
  503: "PLAYBACK_UNAVAILABLE",
};

function nonNegativeInt(v: unknown): number | null {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null;
}

/** The 200 body, or null: a body for another snippet, a URL that is not
 *  http(s), or a window that is not whole non-negative milliseconds is no
 *  clip. Nothing is repaired. */
export function mapCorpusClipPlayback(
  raw: unknown,
  snippetId: string,
): CorpusClipPlayback | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const url = str(r.url);
  const startOffsetMs = nonNegativeInt(r.start_offset_ms);
  const durationMs = nonNegativeInt(r.duration_ms);
  const expiresInS = nonNegativeInt(r.expires_in_s);
  if (str(r.snippet_id) !== snippetId || !/^https?:\/\//i.test(url)) return null;
  if (startOffsetMs === null || durationMs === null || durationMs === 0) return null;
  return { url, startOffsetMs, durationMs, expiresInS: expiresInS ?? 0 };
}

export async function fetchCorpusClipPlayback(
  snippetId: string,
): Promise<CorpusClipPlaybackResult> {
  const result = await bffFetch(
    `/api/v2/coach/corpus/clips/${encodeURIComponent(snippetId)}/playback`,
    { cache: "no-store" },
  );
  if (result.kind === "unauthenticated") {
    return { ok: false, status: 401, code: "UNAUTHENTICATED", error: null, language: null };
  }
  if (result.kind === "network") {
    return { ok: false, status: 0, code: "NETWORK_ERROR", error: null, language: null };
  }
  if (!result.ok) {
    const failure = result.body && typeof result.body === "object"
      ? result.body as Record<string, unknown>
      : {};
    const routing = result.status === 409 || result.status === 428;
    return {
      ok: false,
      status: result.status,
      code: strOrNull(failure.code) ?? PLAYBACK_STATUS_CODES[result.status] ?? null,
      error: routing ? strOrNull(failure.error) : null,
      language: strOrNull(failure.language),
    };
  }
  const clip = mapCorpusClipPlayback(result.body, snippetId);
  return clip
    ? { ok: true, clip }
    : { ok: false, status: result.status, code: "INVALID_PLAYBACK_RESPONSE", error: null, language: null };
}

/* ------------------------------ the label ---------------------------------
 * The WRITE lives in stateRatings.ts — buildRatingBody + saveStateRating,
 * the one ternary instrument every surface shares. The binary + 1–5
 * constructor that used to live here (buildLabelBody / saveConfidenceLabel)
 * was cut with the intensity row (founder 2026-08-11): this module now only
 * READS labels back, historical grades included. */

/* ----------------------- the set-up, archive, restore ---------------------- */

export interface ImportSetup {
  topic: string;
  /** ISO-639-1. */
  language: string;
  speakerLabel: string | null;
  source: string | null;
}

export type SetupResult =
  | { ok: true }
  | { ok: false; status: number; code: string | null; error: string | null };

function failureOf(result: Awaited<ReturnType<typeof bffFetch>>): SetupResult {
  if (result.kind === "unauthenticated") return { ok: false, status: 401, code: "UNAUTHENTICATED", error: null };
  if (result.kind === "network") return { ok: false, status: 0, code: "NETWORK_ERROR", error: null };
  const body = result.body && typeof result.body === "object" ? (result.body as Record<string, unknown>) : {};
  return { ok: false, status: result.status, code: strOrNull(body.code), error: strOrNull(body.error) };
}

/** PUT /training-imports/:id — finish (or correct) an import's set-up without
 *  re-importing it (coach panel lock, CO1 A): topic, language, whose voice,
 *  where it came from. The backend's own code and sentence on a refusal. */
export async function saveImportSetup(sessionId: string, setup: ImportSetup): Promise<SetupResult> {
  const result = await bffFetch(`/api/v2/coach/training-imports/${encodeURIComponent(sessionId)}`, {
    method: "PUT",
    json: {
      topic: setup.topic,
      language: setup.language,
      ...(setup.speakerLabel ? { speaker_label: setup.speakerLabel } : {}),
      ...(setup.source ? { source: setup.source } : {}),
    },
  });
  if (result.kind !== "response" || !result.ok) return failureOf(result);
  return { ok: true };
}

/** DELETE /training-imports/:id — ARCHIVE, not delete: the row leaves the
 *  index; the pieces, the labels and the audio stay (founder Q-B15 A: this
 *  lives in admin). */
export async function archiveTrainingImport(sessionId: string): Promise<SetupResult> {
  const result = await bffFetch(`/api/v2/coach/training-imports/${encodeURIComponent(sessionId)}`, { method: "DELETE" });
  if (result.kind !== "response" || !result.ok) return failureOf(result);
  return { ok: true };
}

/** POST /training-imports/:id/erase — the founder's Delete: the audio, the
 *  moments and the judgements go for good (founder 2026-10-19). */
export async function eraseTrainingImport(sessionId: string): Promise<SetupResult> {
  const result = await bffFetch(`/api/v2/coach/training-imports/${encodeURIComponent(sessionId)}/erase`, { method: "POST" });
  if (result.kind !== "response" || !result.ok) return failureOf(result);
  return { ok: true };
}

/** POST /training-imports/:id/restore — undo the archive. */
export async function restoreTrainingImport(sessionId: string): Promise<SetupResult> {
  const result = await bffFetch(`/api/v2/coach/training-imports/${encodeURIComponent(sessionId)}/restore`, { method: "POST" });
  if (result.kind !== "response" || !result.ok) return failureOf(result);
  return { ok: true };
}
