import "server-only";
import { NextResponse } from "next/server";
import { callBackend, relayVerbatim } from "@/app/api/_lib/backend";

type Params = { params: { replyId: string } };

export const runtime = "nodejs";
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function GET(req: Request, { params }: Params) {
  if (!uuid.test(params.replyId) || req.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  }
  return callBackend(`/v2/chat/appraisal/${params.replyId}/audio`, {
    signal: req.signal,
    relay: async (upstream) => {
      if (!upstream.ok || !upstream.headers.get("content-type")?.startsWith("audio/mpeg")) {
        return relayVerbatim(upstream);
      }
      return new NextResponse(upstream.body, {
        headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, no-store" },
      });
    },
  });
}
