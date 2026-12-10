import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Will's drafts for one moment, and a card saved as the founder types. */
export const GET = proxyRoute("GET", "/v2/admin/ai-page/:recordingId/cards", {
  query: ["moment_id", "cause"],
  noStore: true,
});
export const POST = proxyRoute("POST", "/v2/admin/ai-page/:recordingId/cards", {
  body: "json",
  noStore: true,
});
