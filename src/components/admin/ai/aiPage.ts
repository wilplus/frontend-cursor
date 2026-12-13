/* The AI page's recordings, moments and labels. The screen words stay the
   founder's. A code is only how an answer is kept. */

import { withSessionBearer } from "@/lib/api/sessionBearer";
import { observeQueueAccess } from "../AdminGate";
import { causeLabel, clock, type ReviewedFragment, type ReviewLabel } from "./momentReview";

export type AiSource = "internal" | "external";

export type AiRecording = {
  id: string;
  title: string;
  length_ms: number;
  source: AiSource;
  labeled: number;
  moments: number;
};

export type AiFragment = { id: string; start_ms: number; end_ms: number; cause: string };

export type AiMoment = {
  fragments?: AiFragment[];
  id: string;
  start_ms: number;
  end_ms: number;
  rules: string;
  trembling: "yes" | "no" | "skip" | null;
  cause: string | null;
};

export type AiOpen = {
  id: string;
  playback: { url: string | null; duration_ms: number };
  moments: AiMoment[];
};

export type AiSave = {
  fragments?: AiFragment[];
  recordingId: string;
  momentId: string;
  trembling: NonNullable<AiMoment["trembling"]>;
  fragmentStartMs?: number;
  fragmentEndMs?: number;
  cause?: string;
};

export type AiPageClient = {
  recordings: () => Promise<AiRecording[]>;
  open: (id: string) => Promise<AiOpen>;
  save: (body: AiSave) => Promise<void>;
  upload: (file: File) => Promise<string>;
};

export type LoadedMoment = {
  fragments: ReviewedFragment[];
  id: string;
  from: string;
  to: string;
  start: number;
  end: number;
  label: ReviewLabel | "Skip" | null;
  done: boolean;
  url: string | null;
};

async function read<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error(String(response.status));
  return response.json() as Promise<T>;
}

export const liveClient: AiPageClient = {
  recordings: () => {
    const request = withSessionBearer({ cache: "no-store" }).then((init) =>
      read<{ recordings: AiRecording[] }>("/api/v2/admin/ai-page", init)
    ).then((body) => {
      if (!Array.isArray(body.recordings)) throw new Error("Missing recording list");
      return body.recordings;
    });
    observeQueueAccess(request);
    return request;
  },
  open: async (id) => read<AiOpen>(
    `/api/v2/admin/ai-page/${id}`, await withSessionBearer({ cache: "no-store" })
  ),
  save: async (body) => {
    const result = await read<{ saved?: boolean }>(`/api/v2/admin/ai-page/${body.recordingId}`, await withSessionBearer({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moment_id: body.momentId,
        trembling: body.trembling,
        // Send the whole review or the legacy single range, never a partial save.
        ...(body.fragments ? { fragments: body.fragments } : {
          fragment_start_ms: body.fragmentStartMs, fragment_end_ms: body.fragmentEndMs, cause: body.cause,
        }),
      }),
    }));
    if (result?.saved !== true) throw new Error("Missing label receipt");
  },
  upload: async (file) => {
    const form = new FormData();
    form.append("audio_file", file);
    const receipt = await read<{ session_id: string }>("/api/v2/admin/ai-page/upload", {
      method: "POST", body: form,
    });
    if (!receipt.session_id) throw new Error("Missing upload receipt");
    return receipt.session_id;
  },
};

export function loadMoment(moment: AiMoment, url: string | null): LoadedMoment {
  return {
    id: moment.id,
    fragments: moment.trembling !== "yes" ? [] : (moment.fragments ?? []).flatMap(part => {
      const label = causeLabel(part.cause);
      const range = { from: (part.start_ms - moment.start_ms) / 1000, to: (part.end_ms - moment.start_ms) / 1000 };
      return label ? [{ id: part.id, range, label }] : [];
    }),
    from: clock(moment.start_ms),
    to: clock(moment.end_ms),
    start: moment.start_ms / 1000,
    end: moment.end_ms / 1000,
    label: moment.trembling === "skip" ? "Skip" : moment.trembling === "yes" ? causeLabel(moment.cause) : null,
    done: moment.trembling != null,
    url,
  };
}
