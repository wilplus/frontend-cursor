import { relayLenient } from "@/app/api/_lib/backend";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

export const POST = proxyRoute("POST", "/v2/user/speaking-patterns/founder-chat/training", {
  body: "json", noStore: true, relay: relayLenient(),
});
