import { type NextRequest } from "next/server";
import { callBackend, relayLenient } from "@/app/api/_lib/backend";

export const runtime = "nodejs";
export const maxDuration = 60;

const response = relayLenient();

/** Measure, accept, remove, or build the after of one acted moment (N722). */
export async function POST(
  request: NextRequest,
  { params }: { params: { sessionId: string } },
) {
  const upstream = await callBackend(
    `/v2/user/speaking-patterns/acted/${encodeURIComponent(params.sessionId)}/moment`,
    {
      method: "POST",
      body: await request.text() || "{}",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(55_000),
      relay: response,
    },
  );
  upstream.headers.set("Cache-Control", "no-store");
  return upstream;
}
