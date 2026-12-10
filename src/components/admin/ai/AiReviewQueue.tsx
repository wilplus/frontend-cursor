"use client";

import { useEffect, useRef, useState } from "react";
import AiMomentReview from "./AiMomentReview";
import {
  liveClient,
  loadMoment,
  type AiPageClient,
  type AiRecording,
  type LoadedMoment,
} from "./aiPage";
import { CAUSE_CODE, clock, type FragmentRange, type ReviewLabel } from "./momentReview";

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
  length: string;
  source: "internal" | "external";
  labeled: number;
  total: number;
  moments: LoadedMoment[] | null;
};

function rowFrom(recording: AiRecording): Row {
  return {
    id: recording.id,
    title: recording.title,
    length: clock(recording.length_ms),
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
  const rowsRef = useRef<Row[]>([]);
  const file = useRef<HTMLInputElement>(null);
  rowsRef.current = rows;
  const playing = rows.flatMap((clip) => (clip.moments ?? []).map((moment) => ({ clip, moment }))).find((item) => item.moment.id === momentId);

  useEffect(() => {
    let gone = false;
    client.recordings().then((recordings) => {
      if (!gone) setRows(recordings.map(rowFrom));
    }).catch(() => {
      if (!gone) setRows([]);
    });
    return () => {
      gone = true;
    };
  }, [client]);

  const remember = (next: Row) => {
    setRows((current) => current.map((row) => (row.id === next.id ? next : row)));
    return next;
  };

  const load = async (row: Row) => {
    if (row.moments) return row;
    const opened = await client.open(row.id);
    const moments = opened.moments.map((moment) => loadMoment(moment, opened.playback.url));
    return remember({
      ...row,
      moments,
      labeled: moments.filter((moment) => moment.done).length,
      total: moments.length,
    });
  };

  const choose = (id: string) => {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    const row = rowsRef.current.find((item) => item.id === id);
    if (row && !row.moments) void load(row).catch(() => undefined);
  };

  const upload = async (list: FileList | null) => {
    const chosen = list?.[0];
    if (!chosen) return;
    try {
      await client.upload(chosen);
      setRows((await client.recordings()).map(rowFrom));
    } catch {
      /* The screen has no words for a failed upload. */
    }
  };

  const finish = async (kind: "yes" | "no" | "skip", label?: ReviewLabel, range?: FragmentRange) => {
    const current = rowsRef.current.flatMap((clip) => (clip.moments ?? []).map((moment) => ({ clip, moment }))).find((item) => item.moment.id === momentId);
    if (!current) return;
    if (kind === "yes" && label && range) {
      try {
        await client.save({
          recordingId: current.clip.id,
          momentId: current.moment.id,
          trembling: "yes",
          fragmentStartMs: Math.round(current.moment.start * 1000 + range.from * 1000),
          fragmentEndMs: Math.round(current.moment.start * 1000 + range.to * 1000),
          cause: CAUSE_CODE[label],
        });
      } catch {
        return;
      }
    } else if (kind === "no") {
      try {
        await client.save({
          recordingId: current.clip.id,
          momentId: current.moment.id,
          trembling: "no",
        });
      } catch {
        return;
      }
    }
    const marked = current.clip.moments?.map((moment) => (
      moment.id !== current.moment.id ? moment : {
        ...moment,
        done: kind !== "skip",
        label: kind === "yes" && label ? label : kind === "no" ? null : moment.label,
      }
    )) ?? [];
    const clipIndex = rowsRef.current.findIndex((row) => row.id === current.clip.id);
    const momentIndex = marked.findIndex((moment) => moment.id === current.moment.id);
    const sameRecording = Boolean(marked[momentIndex + 1]);
    let nextClip: Row | undefined = sameRecording
      ? { ...current.clip, moments: marked }
      : rowsRef.current[clipIndex + 1];
    const updated = {
      ...current.clip,
      moments: marked,
      labeled: marked.filter((moment) => moment.done).length,
      total: marked.length,
    };
    if (!marked[momentIndex + 1] && nextClip && nextClip.id !== current.clip.id && !nextClip.moments) {
      try {
        nextClip = await load(nextClip);
      } catch {
        nextClip = undefined;
      }
    }
    const following = marked[momentIndex + 1] ?? nextClip?.moments?.[0] ?? null;
    setRows((items) => items.map((row) => {
      if (row.id === updated.id) return updated;
      if (nextClip && row.id === nextClip.id && nextClip.moments) return nextClip;
      return row;
    }));
    setMomentId(following?.id ?? null);
    setOpenId((following ? (marked[momentIndex + 1] ? current.clip : nextClip) : current.clip)?.id ?? null);
  };

  if (playing) {
    return (
      <div>
        <div className="mx-auto w-full max-w-[640px] px-6 pt-8">
          <button
            type="button"
            onClick={() => setMomentId(null)}
            className="text-sm"
            style={{ color: INK }}
          >
            {playing.clip.title}
          </button>
        </div>
        <AiMomentReview
          key={playing.moment.id}
          caption={`${playing.clip.title} · ${playing.moment.from}–${playing.moment.to}`}
          clip={{ start: playing.moment.start, end: playing.moment.end, url: playing.moment.url }}
          onLabeled={(label, range) => void finish("yes", label, range)}
          onNo={() => void finish("no")}
          onSkip={() => void finish("skip")}
          loadDrafts={client.drafts
            ? (label) => client.drafts!(playing.clip.id, playing.moment.id, CAUSE_CODE[label])
            : undefined}
          onCard={client.saveCard
            ? (card, text, commit, cause) => client.saveCard!(
              playing.clip.id, playing.moment.id, CAUSE_CODE[cause], card.kind, text, commit,
            )
            : undefined}
        />
      </div>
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
            void upload(event.target.files);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => file.current?.click()}
          className="h-9 rounded-full border px-4 text-sm"
          style={{ borderColor: LINE, color: INK, background: "white" }}
        >
          Upload
        </button>
      </div>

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
                onClick={() => choose(clip.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-semibold" style={{ color: INK }}>{clip.title}</span>
                  <span className="mt-0.5 block text-sm tabular-nums" style={{ color: MUTED }}>
                    {clip.length} · {done} of {total}
                  </span>
                </span>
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
                      <span style={{ color: MUTED }}>{moment.label ?? ""}</span>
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
