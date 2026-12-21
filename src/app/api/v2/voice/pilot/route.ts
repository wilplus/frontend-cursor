import { NextResponse } from "next/server";
import { backendFetch, getAccessToken } from "@/app/api/_lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ pilot: false }, { status: 401 });
  const upstream = await backendFetch("/v2/voice/pilot", { method: "GET", token });
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: { "Content-Type": "application/json" },
  });
}
