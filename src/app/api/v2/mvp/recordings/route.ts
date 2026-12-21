import { NextRequest, NextResponse } from "next/server";
import { backendFetch, getAccessToken, BackendNotConfiguredError } from "@/app/api/_lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/v2/mvp/recordings — store the chat recording. The trembling number comes later. */
export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ code: "UNAUTHORIZED" }, { status: 401 });
  try {
    const upstream = await backendFetch("/v2/mvp/recordings", {
      method: "POST",
      headers: { "Content-Type": req.headers.get("content-type") ?? "application/octet-stream" },
      body: req.body,
      duplex: "half",
      token,
    });
    const body = await upstream.text();
    return new NextResponse(body, {
      status: upstream.status,
      headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
    });
  } catch (error) {
    if (error instanceof BackendNotConfiguredError) {
      return NextResponse.json({ code: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
    }
    return NextResponse.json({ code: "UPSTREAM_FAILED" }, { status: 502 });
  }
}
