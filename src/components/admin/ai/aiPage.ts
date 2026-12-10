/* The AI page's recordings, moments and labels. The screen words stay the
   founder's. A code is only how an answer is kept. */

import { causeLabel, clock, type ReviewLabel, type WriterCard } from "./momentReview";

export type AiSource = "internal" | "external";

export type AiRecording = {
  id: string;
  title: string;
  length_ms: number;
  source: AiSource;
  labeled: number;
  moments: number;
};

export type AiMoment = {
  id: string;
  start_ms: number;
  end_ms: number;
  rules: string;
  trembling: "yes" | "no" | null;
  cause: string | null;
};

export type AiOpen = {
  id: string;
  playback: { url: string | null; duration_ms: number };
  moments: AiMoment[];
};

export type AiSave = {
  recordingId: string;
  momentId: string;
  trembling: "yes" | "no";
  fragmentStartMs?: number;
  fragmentEndMs?: number;
  cause?: string;
};

export type AiPageClient = {
  recordings: () => Promise<AiRecording[]>;
  open: (id: string) => Promise<AiOpen>;
  save: (body: AiSave) => Promise<void>;
  upload: (file: File) => Promise<void>;
  /** Stored drafts for one moment. Empty means the approved samples stay. */
  drafts?: (recordingId: string, momentId: string, cause: string) => Promise<WriterCard[] | null>;
  /** Save a card as it is typed, and on Next. */
  saveCard?: (
    recordingId: string,
    momentId: string,
    cause: string,
    kind: string,
    text: string,
    commit: boolean,
  ) => Promise<{ cards?: WriterCard[] }>;
};

export type LoadedMoment = {
  id: string;
  from: string;
  to: string;
  start: number;
  end: number;
  label: ReviewLabel | null;
  done: boolean;
  url: string | null;
};

async function read<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error(String(response.status));
  return response.json() as Promise<T>;
}

export const liveClient: AiPageClient = {
  recordings: async () => {
    const body = await read<{ recordings: AiRecording[] }>("/api/v2/admin/ai-page");
    return body.recordings ?? [];
  },
  open: (id) => read<AiOpen>(`/api/v2/admin/ai-page/${id}`),
  save: async (body) => {
    await read(`/api/v2/admin/ai-page/${body.recordingId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moment_id: body.momentId,
        trembling: body.trembling,
        fragment_start_ms: body.fragmentStartMs,
        fragment_end_ms: body.fragmentEndMs,
        cause: body.cause,
      }),
    });
  },
  upload: async (file) => {
    const form = new FormData();
    form.append("audio_file", file);
    await read("/api/v2/admin/ai-page/upload", { method: "POST", body: form });
  },
  drafts: async (recordingId, momentId, cause) => {
    const query = new URLSearchParams({ moment_id: momentId, cause });
    const body = await read<{ cards?: WriterCard[] }>(
      `/api/v2/admin/ai-page/${recordingId}/cards?${query}`,
    );
    return body.cards && body.cards.length ? body.cards : null;
  },
  saveCard: (recordingId, momentId, cause, kind, text, commit) => read(
    `/api/v2/admin/ai-page/${recordingId}/cards`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moment_id: momentId, cause, kind, text, commit }),
    },
  ),
};

export function loadMoment(moment: AiMoment, url: string | null): LoadedMoment {
  return {
    id: moment.id,
    from: clock(moment.start_ms),
    to: clock(moment.end_ms),
    start: moment.start_ms / 1000,
    end: moment.end_ms / 1000,
    label: moment.trembling === "yes" ? causeLabel(moment.cause) : null,
    done: moment.trembling === "yes" || moment.trembling === "no",
    url,
  };
}
