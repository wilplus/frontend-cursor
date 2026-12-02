import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { callBackend, relayAudio, type Relay } from "./backend";
import { isUuid } from "@/lib/uuid";
import { readBaselineStatus } from "@/lib/willab/baselinePilotContract";

const PILOT_UPSTREAM = "/v2/experiments/baseline-pilot";
const PILOT_CACHE = "private, no-store";
export type PilotRouteContext = { params: { path?: string[] } };

export function pilotError(status: number, code: string): NextResponse {
  return NextResponse.json({ code }, { status, headers: { "Cache-Control": PILOT_CACHE } });
}

const pilotAudio: Relay = async (upstream) => {
  if (!upstream.ok) return pilotError(upstream.status, "PILOT_REQUEST_FAILED");
  if (!upstream.headers.get("content-type")?.startsWith("audio/")) return pilotError(502, "PILOT_UNREADABLE");
  return relayAudio(upstream);
};

const pilotStatus: Relay = async (upstream) => {
  if (!upstream.ok) return pilotError(upstream.status, "PILOT_REQUEST_FAILED");
  try {
    return NextResponse.json(readBaselineStatus(await upstream.json()), { status: upstream.status });
  } catch {
    return pilotError(502, "PILOT_UNREADABLE");
  }
};

const pilotErase: Relay = async (upstream) => {
  if (!upstream.ok) return pilotError(upstream.status, "PILOT_REQUEST_FAILED");
  const result = await upstream.json().catch(() => null);
  return result?.deleted === true
    ? NextResponse.json({ deleted: true }, { status: upstream.status })
    : pilotError(502, "PILOT_UNREADABLE");
};

/** Keep private replay and erasure for recordings saved before collection closed. */
export async function relayBaselinePilot(req: NextRequest, path: string[]): Promise<NextResponse> {
  const audio = req.method === "GET" && path.length === 5 && path[0] === "runs" &&
    isUuid(path[1]) && path[2] === "steps" && /^[A-Za-z0-9_-]{1,80}$/.test(path[3]) && path[4] === "audio";
  if (!audio && (path.length > 0 || !["GET", "DELETE"].includes(req.method))) {
    return pilotError(404, "NOT_FOUND");
  }
  const language = req.nextUrl.searchParams.get("language");
  const destination = audio ? [PILOT_UPSTREAM, ...path.map(encodeURIComponent)].join("/")
    : PILOT_UPSTREAM + (req.method === "GET" && (language === "en" || language === "pl") ? "?language=" + language : "");
  const range = audio ? req.headers.get("range") : null;
  const response = await callBackend(destination, {
    headers: range ? { Range: range } : undefined,
    method: req.method,
    relay: audio ? pilotAudio : req.method === "DELETE" ? pilotErase : pilotStatus,
    redirect: "error",
    signal: AbortSignal.timeout(60_000),
  });
  response.headers.set("Cache-Control", PILOT_CACHE);
  return response;
}
