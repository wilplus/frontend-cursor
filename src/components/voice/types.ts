export type Copy = Record<string, string>;
export type Sentence = { id: string; text: string };
export type Consent = { placeholder?: string; recording?: string; voice_clone?: string };
export type Progress = { n: number; total: number } | null;

export type SessionBody = {
  copy?: Copy;
  consent?: Consent;
  has_consent?: boolean;
  has_voice?: boolean;
  enrollment?: Sentence[];
  enrollment_count?: number;
  sentence?: Sentence | null;
  session_id?: string;
  retry?: boolean;
  progress?: Progress;
  say?: Record<string, string | null>;
};

export type Chat = { id: string; title: string; progress: Progress };

export type Turn = {
  recording_id: string;
  sentence: string;
  job_id: string | null;
  status: string;
  error?: string | null;
  pattern?: string | null;
  word?: string | null;
  say?: string | null;
  take_url?: string;
  clip_url?: string;
};

/** What the person reads next: an enrollment line until the voice is learned, then the sentence. */
export type Step = { kind: "enroll" | "first" | "retake"; sentence: Sentence | null; progress: Progress };

export function nextStep(body: SessionBody): Step {
  const lines = body.enrollment || [];
  const done = body.enrollment_count || 0;
  if (!body.has_voice && lines.length) {
    return {
      kind: "enroll",
      sentence: lines[done] || null,
      progress: { n: Math.min(done + 1, lines.length), total: lines.length },
    };
  }
  return { kind: body.retry ? "retake" : "first", sentence: body.sentence || null, progress: body.progress || null };
}

export function fill(text: string | undefined, values: Record<string, string | number>): string {
  let out = text || "";
  for (const [key, value] of Object.entries(values)) out = out.split(`{${key}}`).join(String(value));
  return out;
}

export async function getJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const response = await fetch(url, init);
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export function postJson<T>(url: string, body: unknown): Promise<T | null> {
  return getJson<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
