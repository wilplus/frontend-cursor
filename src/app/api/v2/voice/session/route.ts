import { NextRequest, NextResponse } from "next/server";
import { backendFetch, getAccessToken } from "@/app/api/_lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Open a chat: the latest one, a named one ({session_id}), or a new one ({new: true}). */
export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ code: "UNAUTHORIZED" }, { status: 401 });
  const body = await req.text().catch(() => "");
  const upstream = await backendFetch("/v2/voice/session", {
    method: "POST",
    token,
    headers: { "Content-Type": "application/json" },
    body: body || "{}",
  });
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: { "Content-Type": "application/json" },
  });
}
