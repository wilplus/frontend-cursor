import { type NextRequest, NextResponse } from "next/server";
import { callBackend, relayLenient } from "@/app/api/_lib/backend";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const maxDuration = 60;

const path = "/v2/user/speaking-patterns/founder-chat";
const relay = relayLenient();
export async function GET(request: NextRequest) {
  const query = new URLSearchParams();
  for (const key of ["take_id", "review_id", "activity", "offset"]) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) query.set(key, value);
  }
  return callBackend(query.size ? `${path}?${query}` : path, { method: "GET", relay });
}
const json = proxyRoute("POST", path, { body: "json", noStore: true, relay });

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) return json(request, { params: {} });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ code: "INVALID_AUDIO" }, { status: 400 });
  }
  return callBackend(path, { method: "POST", body: form, signal: AbortSignal.timeout(55_000), relay });
}
