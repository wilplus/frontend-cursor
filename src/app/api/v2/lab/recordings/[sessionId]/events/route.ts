import "server-only";
import { NextRequest } from "next/server";
import { backendConfigured, backendFetch, failure, getAccessToken } from "@/app/api/_lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Vercel duration cap for ONE SSE connection — 60 is the FREE (Hobby) plan's
// hard ceiling, and a higher value FAILS DEPLOYMENT there (Vercel rejects the
// build rather than clamping). We deploy on Hobby: do not raise this. Jobs
// that outlive a connection see the stream end cleanly; useLabReadoutLive
// reconnects and the bridge re-sends current state, so a long analysis rides
// a chain of ≤60s connections instead of one long one.
export const maxDuration = 60;

// One backend readout per second for the first 10 s of a connection, then
// every 2 s up to 30 s, then every 3 s. Each readout is a database read the
// hosted database logs and bills (Supabase quotas, December 2026); a flat 1 s
// was 55 reads per connection, this is about 25. A finished Take is seen at
// most 3 s after it settles.
function pollDelayMs(elapsedMs: number): number {
  if (elapsedMs < 10_000) return 1_000;
  if (elapsedMs < 30_000) return 2_000;
  return 3_000;
}
const HEARTBEAT_MS = 15_000;
// Close a little before maxDuration so the stream ends as a clean EOF the
// client treats as "reconnect", not a mid-frame kill.
const BRIDGE_WINDOW_MS = 55_000;
// Bounds the SERVER loop only — the FE client owns the real terminal decision
// (it also treats a non-processing state WITH content as done), exactly as it
// did when it polled.
const TERMINAL_STATES = new Set([
  "ready",
  "readout_ready",
  "failed",
  "failed_ideal_text_unconfirmed",
]);

const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  // Defeat intermediary buffering so events flush as they happen.
  "X-Accel-Buffering": "no",
} as const;

/**
 * GET /api/v2/lab/recordings/[sessionId]/events
 *
 * SSE for the async-analysis status the Lab (2s) and Lounge (5s) used to poll
 * from the browser. Same optional-auth trust model as the readout proxy:
 * account token or canonical signed Guest ID. A session UUID alone is never
 * access.
 *
 * BRIDGE: poll the existing readout endpoint SERVER-side (1s at first, then
 * slower; see pollDelayMs) and push only CHANGES down the pipe. The browser holds one
 * streaming connection instead of paying a lambda invocation per tick.
 *
 * There used to be a first attempt at a native backend stream
 * (GET /v2/lab/recordings/<id>/events). The backend never implemented it, so
 * every connection paid one wasted round trip to a 404 before bridging
 * (audit 2026-09-26, glue finding 7). If the backend ever speaks SSE, add the
 * passthrough back behind a flag.
 *
 * Event contract:
 *   `event: status` frames whose `data` is the SAME single-line JSON envelope
 *   GET …/readout returns (the FE client owns the envelope shape, as with the
 *   readout proxy). `: ping` comment heartbeats every ~15s keep intermediaries
 *   from idling the socket. The stream ends after a terminal state (ready /
 *   readout_ready / failed / failed_ideal_text_unconfirmed) or the duration
 *   cap; clients reconnect until THEY decide the job is done.
 */

const NOT_CONFIGURED = {
  status: 502,
  body: { code: "BACKEND_UNAVAILABLE", error: "Backend URL not configured" },
};

export async function GET(
  req: NextRequest,
  { params }: { params: { sessionId: string } },
) {
  // Optional auth — same contract as the readout proxy.
  const token = await getAccessToken();
  const guestOwner = req.headers.get("X-Willab-Guest-Owner");
  const id = encodeURIComponent(params.sessionId);
  const identity: Record<string, string> =
    !token && guestOwner ? { "X-Willab-Guest-Owner": guestOwner } : {};

  // No backend URL is the one failure this route reports; anything else is
  // retried by the bridge's per-tick fetches, the same behavior the client's
  // own poll had.
  if (!backendConfigured()) return failure(NOT_CONFIGURED);

  const encoder = new TextEncoder();
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (text: string): boolean => {
        if (cancelled) return false;
        try {
          controller.enqueue(encoder.encode(text));
          return true;
        } catch {
          cancelled = true; // client went away mid-enqueue
          return false;
        }
      };

      const run = async () => {
        const startedAt = Date.now();
        let lastPayload: string | null = null;
        let lastSent = Date.now();
        send(": connected\n\n");
        while (
          !cancelled &&
          !req.signal.aborted &&
          Date.now() - startedAt < BRIDGE_WINDOW_MS
        ) {
          let state: string | null = null;
          try {
            const upstream = await backendFetch(
              `/v2/lab/recordings/${id}/readout`,
              { method: "GET", headers: identity, token, signal: req.signal },
            );
            if (upstream.ok) {
              const parsed: unknown = await upstream.json().catch(() => null);
              if (parsed && typeof parsed === "object") {
                // Re-serialize compact: SSE frames are newline-delimited, so
                // the data payload must be a single line.
                const payload = JSON.stringify(parsed);
                if (payload !== lastPayload) {
                  lastPayload = payload;
                  if (!send(`event: status\ndata: ${payload}\n\n`)) break;
                  lastSent = Date.now();
                }
                const s = (parsed as Record<string, unknown>).state;
                if (typeof s === "string") state = s;
              }
            }
          } catch {
            // Upstream blip — the next tick retries, mirroring the old client
            // poll's "null responses just keep polling".
          }
          if (state && TERMINAL_STATES.has(state)) break;
          if (Date.now() - lastSent > HEARTBEAT_MS) {
            if (!send(": ping\n\n")) break;
            lastSent = Date.now();
          }
          await new Promise((r) => setTimeout(r, pollDelayMs(Date.now() - startedAt)));
        }
        try {
          controller.close();
        } catch {
          // Already errored/cancelled — the flag is all the cleanup there is.
        }
      };
      void run();
    },
    cancel() {
      cancelled = true;
    },
  });

  return new Response(stream, { status: 200, headers: SSE_HEADERS });
}
