import { relayAudio, relayLenient } from "@/app/api/_lib/backend";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

const error = relayLenient();
export const GET = proxyRoute("GET", "/v2/user/speaking-patterns/founder-chat/audio/:id", {
  noStore: true,
  range: true,
  relay: (response) => response.ok ? relayAudio(response) : error(response),
});
