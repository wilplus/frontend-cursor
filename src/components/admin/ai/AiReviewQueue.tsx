"use client";

import { useState } from "react";
import AiMomentReview from "./AiMomentReview";
import type { ReviewLabel } from "./momentReview";

/* -------------------------------------------------------------------------- */
/*  Design of the list that comes before Trembling (founder 2026-12-10).       */
/*  A recording is a row. Open it and its moments sit underneath. A moment     */
/*  opens the review. Finishing a moment opens the next moment of that         */
/*  recording, and finishing the recording opens the next recording.           */
/*  Internal is a real Take from the app. External is an upload.               */
/* -------------------------------------------------------------------------- */

const INK = "#151515";
const LINE = "#DAD8D5";
const MUTED = "#8A8682";

type Source = "internal" | "external";

type Moment = {
  id: string;
  from: string;
  to: string;
  label: ReviewLabel | null;
};

type Clip = {
  id: string;
  title: string;
  length: string;
  source: Source;
  moments: Moment[];
};

const STARTER: Clip[] = [
  {
    id: "take-4",
    title: "Take 4",
    length: "2:14",
    source: "internal",
    moments: [
      { id: "t4-1", from: "0:04", to: "0:11", label: "breath/pause" },
      { id: "t4-2", from: "0:22", to: "0:31", label: "searching" },
      { id: "t4-3", from: "0:41", to: "0:55", label: null },
      { id: "t4-4", from: "1:10", to: "1:18", label: null },
      { id: "t4-5", from: "1:40", to: "1:52", label: null },
    ],
  },
  {
    id: "upload-1",
    title: "board-meeting.m4a",
    length: "6:02",
    source: "external",
    moments: [
      { id: "u1-1", from: "0:18", to: "0:27", label: null },
      { id: "u1-2", from: "1:04", to: "1:16", label: null },
      { id: "u1-3", from: "2:40", to: "2:51", label: null },
      { id: "u1-4", from: "4:12", to: "4:20", label: null },
    ],
  },
  {
    id: "take-1",
    title: "Take 1",
    length: "0:48",
    source: "internal",
    moments: [
      { id: "t1-1", from: "0:06", to: "0:14", label: "hard word" },
      { id: "t1-2", from: "0:21", to: "0:29", label: "breath/pause" },
      { id: "t1-3", from: "0:33", to: "0:40", label: "searching" },
    ],
  },
];

export default function AiReviewQueue() {
  const [clips, setClips] = useState<Clip[]>(STARTER);
  const [openId, setOpenId] = useState<string | null>(null);
  const [momentId, setMomentId] = useState<string | null>(null);
  const playing = clips.flatMap((clip) => clip.moments.map((moment) => ({ clip, moment }))).find((row) => row.moment.id === momentId);

  const choose = (id: string) => setOpenId((current) => (current === id ? null : id));

  const upload = () => {
    const id = `upload-${clips.length + 1}`;
    setClips((current) => [
      {
        id,
        title: "uploaded-clip.m4a",
        length: "1:08",
        source: "external",
        moments: [
          { id: `${id}-1`, from: "0:03", to: "0:12", label: null },
          { id: `${id}-2`, from: "0:28", to: "0:36", label: null },
        ],
      },
      ...current,
    ]);
    setOpenId(id);
  };

  const finish = (label: ReviewLabel) => {
    if (!playing) return;
    const clipIndex = clips.findIndex((clip) => clip.id === playing.clip.id);
    const momentIndex = playing.clip.moments.findIndex((moment) => moment.id === playing.moment.id);
    const following = playing.clip.moments[momentIndex + 1];
    const nextClip = clips[clipIndex + 1];
    const next = following ?? nextClip?.moments[0];
    setClips((current) => current.map((clip) => clip.id !== playing.clip.id ? clip : {
      ...clip,
      moments: clip.moments.map((moment) => moment.id === playing.moment.id ? { ...moment, label } : moment),
    }));
    setMomentId(next?.id ?? null);
    setOpenId((following ? playing.clip : nextClip)?.id ?? playing.clip.id);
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
          onLabeled={finish}
        />
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-6 pb-16 pt-8">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={upload}
          className="h-9 rounded-full border px-4 text-sm"
          style={{ borderColor: LINE, color: INK, background: "white" }}
        >
          Upload
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {clips.map((clip) => {
          const done = clip.moments.filter((moment) => moment.label).length;
          const open = openId === clip.id;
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
                    {clip.length} · {done} of {clip.moments.length}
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
              {open ? (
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
