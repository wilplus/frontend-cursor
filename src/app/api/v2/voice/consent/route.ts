import { NextRequest, NextResponse } from "next/server";
import { backendFetch, getAccessToken } from "@/app/api/_lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ code: "UNAUTHORIZED" }, { status: 401 });
  const upstream = await backendFetch("/v2/voice/consent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: await req.text(),
    token,
  });
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: { "Content-Type": "application/json" },
  });
}
