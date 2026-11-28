import { relayLenient } from "@/app/api/_lib/backend";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const maxDuration = 30;

/** One acted recording, while its words are written out (backend N719). */
export const GET = proxyRoute("GET", "/v2/user/speaking-patterns/acted/:sessionId", {
  relay: relayLenient(),
  noStore: true,
});
