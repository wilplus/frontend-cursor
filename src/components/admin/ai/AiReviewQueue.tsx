"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { awaitImport } from "@/services/api/trainingCorpus";
import { SpeakerUpload } from "./SpeakerUpload";
import AiMomentReview from "./AiMomentReview";
import { useRecordingBuffer } from "./useMomentAudio";
import {
  liveClient,
  loadMoment,
  StaleFragment,
  type AiFragment,
  type AiPageClient,
  type CauseCheckpoint,
  type AiRecording,
  type LoadedMoment,
  type Review,
  type SpeakerChoice,
} from "./aiPage";
import { causeLabel, clock } from "./momentReview";

/* -------------------------------------------------------------------------- */
/*  The recordings, then each moment (founder 2026-12-10). Internal is a Take. */
/*  External is an upload. Finishing a moment opens the next moment, and       */
/*  finishing the recording opens the next recording.                          */
/* -------------------------------------------------------------------------- */

const INK = "#151515";
const LINE = "#DAD8D5";
const MUTED = "#8A8682";

type Row = {
  id: string;
  title: string;
  lengthMs: number;
  source: "internal" | "external";
  labeled: number;
  total: number;
  moments: LoadedMoment[] | null;
  playbackExpiresAt?: number;
  playbackMs?: number;
};

function rowFrom(recording: AiRecording): Row {
  return {
    id: recording.id,
    title: recording.title,
    lengthMs: recording.length_ms,
    source: recording.source,
    labeled: recording.labeled,
    total: recording.moments,
    moments: null,
  };
}

export default function AiReviewQueue(props: { client?: AiPageClient }) {
  const client = props?.client ?? liveClient;
  const [rows, setRows] = useState<Row[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [momentId, setMomentId] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [processing, setProcessing] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const checks = useRef(new Set<AbortController>());
  const opening = useRef(new Map<string, Promise<Row>>());
  const rowsRef = useRef<Row[]>([]);
  const file = useRef<HTMLInputElement>(null);
  rowsRef.current = rows;
  const clip = rows.find((row) => row.id === openId);
  const recording = useRecordingBuffer(openId, clip?.playbackExpiresAt);
  const moment = clip?.moments?.find((item) => item.id === momentId);
  const playing = clip && moment ? { clip, moment } : null;

  useEffect(() => {
    let gone = false;
    const activeChecks = checks.current;
    client.recordings().then((recordings) => {
      if (!gone) setRows((current) => {
        // An upload can finish before the initial list request returns.
        const existing = new Set(current.map((row) => row.id));
        return [...current, ...recordings.filter((item) => !existing.has(item.id)).map(rowFrom)];
      });
    }).catch(() => {
      // Keep any recording already added during the initial load.
    });
    return () => {
      gone = true;
      for (const controller of activeChecks) controller.abort();
    };
  }, [client]);

  const remember = (next: Row) => {
    setRows((current) => current.map((row) => (row.id === next.id ? next : row)));
    return next;
  };

  const load = (row: Row): Promise<Row> => {
    if (row.moments) return Promise.resolve(row);
    const pending = opening.current.get(row.id);
    if (pending) return pending;
    // The backend signs for 300 seconds. Start before the request so the
    // reuse window never includes time spent waiting for the response.
    const playbackExpiresAt = Date.now() + 300_000;
    const request = client.open(row.id).then((opened) => {
      const moments = opened.moments.map((moment) => loadMoment(moment, opened.playback.url));
      return remember({
        ...row,
        playbackExpiresAt,
        playbackMs: opened.playback.duration_ms,
        moments,
        labeled: moments.filter((moment) => moment.done).length,
        total: moments.length,
      });
    }).finally(() => {
      opening.current.delete(row.id);
    });
    opening.current.set(row.id, request);
    return request;
  };

  const choose = (id: string) => {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    const row = rowsRef.current.find((item) => item.id === id);
    if (row && !row.moments) {
      void load(row).catch(() => setOpenId((current) => current === id ? null : current));
    }
  };

  const upload = async (speaker: SpeakerChoice, requestId: string) => {
    const chosen = pendingFile;
    if (!chosen || sending) return;
    const controller = new AbortController();
    checks.current.add(controller);
    setUploadError(null);
    setSending(chosen.name);
    const sessionId = await client.upload(chosen, speaker, requestId).catch(() => null);
    if (controller.signal.aborted) return;
    setSending(null);
    if (!sessionId) {
      checks.current.delete(controller);
      setUploadError(`${chosen.name} · Upload failed. Try again.`);
      return;
    }

    setPendingFile(null);
    setProcessing((current) => ({ ...current, [sessionId]: chosen.name }));
    const refresh = `${chosen.name} · Uploaded. Refresh to check status.`;
    try {
      // The upload receipt confirms delivery. The status route uses the admin session cookie.
      const result = await awaitImport(sessionId, null, controller.signal);
      if (controller.signal.aborted) return;
      if (!result.ok) {
        setUploadError(result.code ? refresh : `${chosen.name} · Processing failed.`);
        return;
      }
      const recording = (await client.recordings()).find((item) => item.id === sessionId);
      if (!recording) {
        setUploadError(refresh);
        return;
      }
      const ready = rowFrom(recording);
      // A new import can become ready before the queue has stored its moments.
      if (!ready.total) {
        const { moments } = await client.open(sessionId);
        if (!moments.length) {
          setUploadError(refresh);
          return;
        }
        ready.total = moments.length;
        ready.labeled = moments.filter((moment) => moment.trembling !== null).length;
      }
      setRows((current) => [ready, ...current.filter((row) => row.id !== sessionId)]);
    } catch {
      setUploadError(refresh);
    } finally {
      checks.current.delete(controller);
      setProcessing((current) => {
        const next = { ...current };
        delete next[sessionId];
        return next;
      });
    }
  };

  const confirmCause = async (state: CauseCheckpoint) => {
    if (!playing) throw new Error("No open moment");
    const { clip, moment } = playing;
    const checkpoint = await client.confirmCause(clip.id, moment.id, state);
    const selected = state.fragments.find(part => part.id === state.current);
    const stored = checkpoint.fragments.find(part => part.id === checkpoint.current);
    if (!selected || !stored || stored.id !== selected.id || stored.cause !== selected.cause ||
        stored.start_ms !== selected.start_ms || stored.end_ms !== selected.end_ms) {
      throw new Error("Missing confirmed fragment");
    }
    remember({ ...clip, moments: (clip.moments ?? []).map(row =>
      row.id === moment.id ? { ...row, checkpoint } : row) });
    return checkpoint.can_propose !== false;
  };

  const propose = async (part: AiFragment) => {
    if (!playing) throw new Error("No open moment");
    const { clip, moment } = playing;
    // A replacement for a skipped moment remains manual until the new Yes is saved.
    if (moment.label === "Skip") return null;
    try {
      return await client.propose(clip.id, moment.id, moment.rules, part);
    } catch (error) {
      if (error instanceof StaleFragment) {
        setMomentId(null);
        void load(remember({ ...clip, moments: null })).catch(() => setOpenId(null));
      }
      throw error;
    }
  };

  // Only a successful save advances. Back leaves the moment unchanged.
  const saveReview = async (fragments: AiFragment[], review: Review | "skip") => {
    if (!playing) throw new Error("No open moment");
    const { clip, moment } = playing;
    const target = { recordingId: clip.id, momentId: moment.id };
    const saved = await client.save(review !== "skip" ? {
      ...target, review, trembling: fragments.length ? "yes" : "no",
      ...(moment.label === "Skip" ? { replacesSkip: true as const } : {}),
      ...(fragments.length ? { fragments } : {}),
    } : { ...target, trembling: "skip" });
    const kept = review !== "skip" ? saved ?? fragments : [];
    const marked = (clip.moments ?? []).map((row) => row.id !== moment.id ? row : {
      ...row, checkpoint: undefined, first_answer: undefined, done: true, fragments: kept, review: review === "skip" ? undefined : review,
      label: review !== "skip" ? causeLabel(kept[0]?.cause ?? null) : "Skip" as const,
    });
    remember({ ...clip, moments: marked, labeled: marked.filter((row) => row.done).length });
    return kept;
  };

  const advance = async () => {
    const current = playing;
    if (!current) return;
    const marked = current.clip.moments ?? [];
    const clipIndex = rowsRef.current.findIndex((row) => row.id === current.clip.id);
    const momentIndex = marked.findIndex((moment) => moment.id === current.moment.id);
    const sameRecording = Boolean(marked[momentIndex + 1]);
    let nextClip: Row | undefined = sameRecording
      ? { ...current.clip, moments: marked }
      : rowsRef.current[clipIndex + 1];
    if (!marked[momentIndex + 1] && nextClip && nextClip.id !== current.clip.id && !nextClip.moments) {
      try {
        nextClip = await load(nextClip);
      } catch {
        nextClip = undefined;
      }
    }
    const following = marked[momentIndex + 1] ?? nextClip?.moments?.[0] ?? null;
    setMomentId(following?.id ?? null);
    setOpenId((following ? (marked[momentIndex + 1] ? current.clip : nextClip) : current.clip)?.id ?? null);
  };

  if (playing) {
    return (
        <AiMomentReview
          key={`${playing.clip.id}:${playing.moment.id}`}
          clip={{
            start: playing.moment.start, end: playing.moment.end, url: playing.moment.url,
            recording,
            recordingSeconds: Math.max(playing.clip.lengthMs, playing.clip.playbackMs || 0) / 1000,
          }}
          refreshUrl={async () => (await client.open(playing.clip.id)).playback.url}
          fragments={playing.moment.fragments}
          onConfirmCause={confirmCause}
          onProposal={propose}
          checkpoint={playing.moment.checkpoint}
          firstAnswer={playing.moment.first_answer}
          review={playing.moment.review}
          onListen={(trembling, mark) => client.listen({
            recordingId: playing.clip.id, momentId: playing.moment.id, trembling, ...(mark && { mark }),
          })}
          onExit={() => setMomentId(null)}
          onSkip={async () => { await saveReview([], "skip"); }}
          onSave={saveReview}
          onNext={advance}
        />
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-6 pb-16 pt-8">
      <div className="flex justify-end">
        <input
          ref={file}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(event) => {
            setUploadError(null);
            setPendingFile(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
        {pendingFile ? <SpeakerUpload file={pendingFile} busy={Boolean(sending)} list={client.speakers}
          cancel={() => { setPendingFile(null); setUploadError(null); }} confirm={upload} /> : <button
          type="button"
          onClick={() => file.current?.click()}
          disabled={Boolean(sending)}
          aria-busy={Boolean(sending) || undefined}
          className="flex h-9 items-center gap-2 rounded-full border px-4 text-sm disabled:opacity-60"
          style={{ borderColor: LINE, color: INK, background: "white" }}
        >
          Upload
        </button>}
      </div>

      <div role="status" className="flex flex-col gap-2 empty:hidden">
        {sending && <UploadStatus name={sending} status="Uploading…" />}
        {Object.entries(processing).map(([id, name]) => (
          <UploadStatus key={id} name={name} status="Uploaded · Processing…" />
        ))}
      </div>
      {uploadError && <p role="alert" className="break-words text-sm text-red-700">{uploadError}</p>}

      <div className="flex flex-col gap-2">
        {rows.map((clip) => {
          const open = openId === clip.id;
          const done = clip.moments ? clip.moments.filter((moment) => moment.done).length : clip.labeled;
          const total = clip.moments ? clip.moments.length : clip.total;
          return (
            <section key={clip.id} className="rounded-2xl border bg-white" style={{ borderColor: LINE }}>
              <button
                type="button"
                aria-expanded={open}
                aria-busy={open && !clip.moments}
                onClick={() => choose(clip.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-semibold" style={{ color: INK }}>{clip.title}</span>
                  <span className="mt-0.5 block text-sm tabular-nums" style={{ color: MUTED }}>
                    {clock(clip.lengthMs)} · {done} of {total}
                  </span>
                </span>
                {open && !clip.moments && (
                  <Loader2 aria-hidden className="h-4 w-4 shrink-0 animate-spin text-orange-600" />
                )}
                <span
                  className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium"
                  style={{
                    color: INK,
                    background: clip.source === "external" ? "#FBECE3" : "#F4F3F2",
                  }}
                >
                  {clip.source === "internal" ? "Internal" : "External"}
                </span>
              </button>
              {open && clip.moments ? (
                <div className="flex flex-col gap-1 px-3 pb-3">
                  {clip.moments.map((moment) => (
                    <button
                      key={moment.id}
                      type="button"
                      onClick={() => setMomentId(moment.id)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm"
                      style={{ background: "#FAF9F8", color: INK }}
                    >
                      <span className="tabular-nums">{moment.from}–{moment.to}</span>
                      <span style={{ color: MUTED }}>{moment.fragments.length > 1 ? moment.fragments.length + " fragments" : moment.label ?? (moment.done ? moment.fragments.length ? "Can’t tell" : "No" : "")}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </main>
  );
}

function UploadStatus({ name, status }: { name: string; status: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: LINE }}>
      <Loader2 aria-hidden className="h-5 w-5 shrink-0 animate-spin text-orange-600" />
      <div className="min-w-0">
        <p className="truncate font-semibold">{name}</p>
        <p className="text-sm text-neutral-600">{status}</p>
      </div>
    </div>
  );
}
