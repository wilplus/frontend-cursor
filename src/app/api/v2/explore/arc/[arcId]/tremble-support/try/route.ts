import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

/** Check a try the speaker already recorded. Praise, or nothing (N782, N785). */
export const POST = proxyRoute("POST", "/v2/explore/arc/:arcId/tremble-support/try", {
  body: "json", noStore: true,
});
