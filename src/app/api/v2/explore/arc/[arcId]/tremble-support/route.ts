import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

/** One written support for this Take. The ladder already decided (N782, N785). */
export const GET = proxyRoute("GET", "/v2/explore/arc/:arcId/tremble-support", {
  query: ["take_session_id"], noStore: true,
});
