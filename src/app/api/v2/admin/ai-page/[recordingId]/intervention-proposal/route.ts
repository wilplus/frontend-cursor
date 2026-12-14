import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = proxyRoute("POST", "/v2/admin/ai-page/:recordingId/intervention-proposal", {
  body: "json", noStore: true,
});
