import { NextRequest, NextResponse } from "next/server";
import { backendFetch, getAccessToken } from "@/app/api/_lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, context: { params: { id: string } }) {
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ code: "UNAUTHORIZED" }, { status: 401 });
  const { id } = context.params;
  const upstream = await backendFetch(`/v2/voice/jobs/${id}`, { method: "GET", token });
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
  });
}
