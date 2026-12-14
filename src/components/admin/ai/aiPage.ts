/* The AI page's recordings, moments and labels. The screen words stay the
   founder's. A code is only how an answer is kept. */

import { withSessionBearer } from "@/lib/api/sessionBearer";
import { observeQueueAccess } from "../AdminGate";
import { causeLabel, clock, type ReviewLabel } from "./momentReview";

export type Speaker = { id: string; name: string };
export type SpeakerChoice = { id: string } | { name: string };

export type AiSource = "internal" | "external";

export type AiRecording = {
  id: string;
  title: string;
  length_ms: number;
  source: AiSource;
  labeled: number;
  moments: number;
};

export type Bounds = { start_ms: number; end_ms: number };
export type Scan = {
  mark?: Bounds & { id: string };
  answer: "yes" | "no";
  ranges: (Bounds & { id: string })[];
  words: (Bounds & { text: string })[];
};
export type Review = { choices: Record<string, string>; complete: boolean };
export type AiFragment = {
  id: string;
  start_ms: number;
  end_ms: number;
  cause: string;
  comment: string;
  quote?: string;
  intervention_id?: string;
  kind?: "coaching" | "rephrase" | "skip";
  draft?: string;
};

export type Proposal = Bounds & {
  proposal_id: string;
  fragment_id: string;
  kind: "coaching" | "rephrase";
  text: string;
  cards: Partial<Record<"coaching" | "rephrase", string>>;
};

export class StaleFragment extends Error {}

export type CauseCheckpoint = {
  can_propose?: false;
  fragments: AiFragment[];
  current: string;
  single: boolean;
  choices: Review["choices"];
};
export type AiMoment = {
  checkpoint?: CauseCheckpoint;
  first_answer?: Scan["answer"];
  review?: Review;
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
  review?: Review;
  recordingId: string;
  momentId: string;
  trembling: "yes" | "no" | "skip";
  replacesSkip?: true;
  fragments?: AiFragment[];
};

export type AiPageClient = {
  propose: (recordingId: string, momentId: string, rules: string, part: AiFragment) => Promise<Proposal | null>;
  confirmCause: (recordingId: string, momentId: string, state: CauseCheckpoint) => Promise<CauseCheckpoint>;
  listen: (body: AiSave & { trembling: Scan["answer"]; mark?: Bounds }) => Promise<Scan>;
  recordings: () => Promise<AiRecording[]>;
  open: (id: string) => Promise<AiOpen>;
  save: (body: AiSave) => Promise<AiFragment[] | void>;
  speakers: () => Promise<Speaker[]>;
  upload: (file: File, speaker: SpeakerChoice, requestId: string) => Promise<string>;
};

export type LoadedMoment = {
  rules: string;
  checkpoint?: CauseCheckpoint;
  first_answer?: Scan["answer"];
  review?: Review;
  fragments: AiFragment[];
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
  listen: (body) => read<Scan>(`/api/v2/admin/ai-page/${body.recordingId}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "listen", moment_id: body.momentId, trembling: body.trembling, mark: body.mark }),
  }),
  propose: async (recordingId, momentId, rules, part) => {
    const response = await fetch(`/api/v2/admin/ai-page/${recordingId}/intervention-proposal`,
      await withSessionBearer({
        method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moment_id: momentId, rules_version: rules, fragment_id: part.id }),
      }));
    if (response.status === 409 || response.status === 404) throw new StaleFragment();
    if (!response.ok) throw new Error(String(response.status));
    const { proposal }: { proposal: Proposal | null } = await response.json();
    if (proposal === null) return null;
    if (!proposal || typeof proposal.proposal_id !== "string" || !proposal.proposal_id.trim() ||
        !["coaching", "rephrase"].includes(proposal.kind) || !proposal.cards ||
        typeof proposal.text !== "string" || proposal.text !== proposal.cards[proposal.kind] ||
        Object.entries(proposal.cards).some(([kind, text]) => !["coaching", "rephrase"].includes(kind) ||
          typeof text !== "string" || !text.trim() || text.length > 320 || text.includes("\0"))) {
      throw new Error("Invalid proposal");
    }
    if (proposal.fragment_id !== part.id || proposal.start_ms !== part.start_ms || proposal.end_ms !== part.end_ms)
      throw new StaleFragment();
    return proposal;
  },
  confirmCause: async (recordingId, momentId, state) => {
    const result = await read<{ saved: boolean; checkpoint: CauseCheckpoint }>(`/api/v2/admin/ai-page/${recordingId}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "confirm_cause", moment_id: momentId, current: state.current, single: state.single,
        fragments: state.fragments.map(({ quote: _quote, ...fragment }) => fragment),
        review: { choices: state.choices, complete: false },
      }),
    });
    if (!result.saved || result.checkpoint?.current !== state.current) throw new Error("Missing cause");
    return result.checkpoint;
  },
  save: async (body) => {
    const result = await read<{ saved: boolean; fragments?: AiFragment[] }>(`/api/v2/admin/ai-page/${body.recordingId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moment_id: body.momentId,
        trembling: body.trembling,
        replaces_skip: body.replacesSkip,
        review: body.review,
        fragments: body.fragments?.map(({ quote: _quote, ...fragment }) => fragment),
      }),
    });
    if (result.saved !== true) throw new Error("Missing save receipt");
    if (body.fragments && !result.fragments?.length) throw new Error("Missing saved fragments");
    return result.fragments;
  },
  speakers: async () => {
    const result = await read<{ speakers: Speaker[] }>("/api/v2/admin/ai-page/upload", { cache: "no-store" });
    if (!Array.isArray(result.speakers)) throw new Error("Missing speaker list");
    return result.speakers;
  },
  upload: async (file, speaker, requestId) => {
    const form = new FormData();
    form.append("idempotency_key", requestId);
    if ("id" in speaker) form.append("speaker_id", speaker.id);
    else form.append("speaker_name", speaker.name);
    form.append("audio_file", file);
    const receipt = await read<{ session_id: string }>("/api/v2/admin/ai-page/upload", {
      method: "POST", body: form,
    });
    if (!receipt.session_id) throw new Error("Missing upload receipt");
    return receipt.session_id;
  },
};

export function loadMoment(moment: AiMoment, url: string | null): LoadedMoment {
  const skipped = moment.trembling === "skip";
  return {
    id: moment.id,
    rules: moment.rules,
    fragments: skipped ? [] : moment.fragments ?? [],
    checkpoint: skipped ? undefined : moment.checkpoint,
    first_answer: skipped ? undefined : moment.first_answer,
    review: skipped ? undefined : moment.review,
    from: clock(moment.start_ms),
    to: clock(moment.end_ms),
    start: moment.start_ms / 1000,
    end: moment.end_ms / 1000,
    label: skipped ? "Skip" : moment.trembling === "yes" ? causeLabel(moment.cause) : null,
    done: moment.trembling != null,
    url,
  };
}
