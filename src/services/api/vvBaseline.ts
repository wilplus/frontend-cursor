import { getAuthToken } from "@/lib/api/auth-client";

export type VvReport = { turn: string; kind: "energy" | "feeling" };

/** Public state of the first Speaking Coach voice setup. */
export type VvBaseline = {
  ready: boolean;
  progress: number;
  recording_locked: boolean;
  remaining_s?: number;
  can_continue?: boolean;
  first_take?: boolean;
  report?: VvReport | null;
};

const path = "/api/v2/user/vv-baseline";
const publicBackend = (process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/+$/, "");
const BFF_AUDIO_LIMIT = 4 * 1024 * 1024;

async function read(response: Response): Promise<VvBaseline | null> {
  if (!response.ok) return null;
  const state = await response.json() as Partial<VvBaseline>;
  if (typeof state.ready !== "boolean") return null;
  return {
    ready: state.ready,
    progress: typeof state.progress === "number" && Number.isFinite(state.progress) ? state.progress : 0,
    recording_locked: state.recording_locked === true,
    remaining_s: typeof state.remaining_s === "number" && Number.isFinite(state.remaining_s) ? state.remaining_s : undefined,
    can_continue: state.can_continue === true,
    first_take: state.first_take === true,
    report: typeof state.report?.turn === "string" && (state.report.kind === "energy" || state.report.kind === "feeling") ? state.report : null,
  };
}

export async function fetchVvBaseline() {
  return read(await fetch(path, { cache: "no-store", credentials: "include" }));
}

async function actionVvBaseline(body: { action: "continue" } | ({ action: "report"; value: string } & VvReport)) {
  return read(await fetch(path, {
    method: "POST", cache: "no-store", credentials: "include",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
}

export const continueVvBaseline = () => actionVvBaseline({ action: "continue" });
export const reportVvBaseline = (report: VvReport, value: string) => actionVvBaseline({ action: "report", ...report, value });

export async function uploadVvBaseline(file: File, language: "en" | "pl") {
  const form = new FormData();
  form.append("audio", file);
  form.append("language", language);
  if (file.size > BFF_AUDIO_LIMIT) {
    const token = publicBackend ? await getAuthToken() : null;
    if (!token) return null;
    return read(await fetch(publicBackend + "/v2/user/vv-baseline/audio", {
      method: "POST", cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, "X-Requested-With": "willab" },
      body: form,
    }));
  }
  return read(await fetch(path + "/audio", { method: "POST", credentials: "include", body: form }));
}
