import { NextRequest, NextResponse } from "next/server";
import { backendFetch, getAccessToken } from "@/app/api/_lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Every take in one chat, with the coach's words and both clips. */
export async function GET(_req: NextRequest, context: { params: { id: string } }) {
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ code: "UNAUTHORIZED" }, { status: 401 });
  const id = encodeURIComponent(context.params.id);
  const upstream = await backendFetch(`/v2/voice/chats/${id}`, { method: "GET", token });
  return new NextResponse(await upstream.text(), {
    status: upstream.status,
    headers: { "Content-Type": "application/json" },
  });
}
