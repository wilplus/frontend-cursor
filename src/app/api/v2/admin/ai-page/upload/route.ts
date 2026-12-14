import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";
import { NextRequest, NextResponse } from "next/server";
import { callBackend, failure, getAccessToken, type Failures } from "@/app/api/_lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* One file, forwarded whole. The backend fills the language from the profile
   and starts the existing training import. */
const FAILURES: Failures = {
  unauthenticated: { status: 401, body: { code: "UNAUTHENTICATED", error: "Not authenticated" } },
  notConfigured: { status: 502, body: { code: "BACKEND_UNAVAILABLE", error: "Backend URL not configured" } },
  unreachable: { status: 502, body: { code: "PROXY_ERROR", error: "Import service unavailable." } },
};

export const GET = proxyRoute("GET", "/v2/admin/ai-page/upload", { noStore: true });

export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  if (!token) return failure(FAILURES.unauthenticated!);
  let inbound: FormData;
  try {
    inbound = await req.formData();
  } catch {
    return NextResponse.json({ code: "INVALID_MULTIPART" }, { status: 400 });
  }
  const out = new FormData();
  for (const [key, value] of inbound.entries()) out.append(key, value);
  const response = await callBackend("/v2/admin/ai-page/upload", {
    method: "POST",
    body: out,
    token,
    failures: FAILURES,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
