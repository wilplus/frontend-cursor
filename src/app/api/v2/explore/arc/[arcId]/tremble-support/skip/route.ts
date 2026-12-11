import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

/** The speaker leaves this offer. A skip is not a failure (N782, N785). */
export const POST = proxyRoute("POST", "/v2/explore/arc/:arcId/tremble-support/skip", {
  body: "json", noStore: true,
});
