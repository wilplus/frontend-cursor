/** The Speaking Coach warm-up. Cue numbers stay on the server (N718). */
export type VvBaseline = { ready: boolean; progress: number; recording_locked: boolean };

export async function fetchVvBaseline(): Promise<VvBaseline | null> {
  const response = await fetch("/api/v2/user/vv-baseline", { cache: "no-store", credentials: "include" });
  if (!response.ok) return null;
  const body = await response.json() as Partial<VvBaseline>;
  if (typeof body.ready !== "boolean") return null;
  return {
    ready: body.ready,
    progress: typeof body.progress === "number" && Number.isFinite(body.progress) ? body.progress : 0,
    recording_locked: body.recording_locked === true,
  };
}
