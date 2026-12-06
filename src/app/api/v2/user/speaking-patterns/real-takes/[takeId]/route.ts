import { relayLenient } from "@/app/api/_lib/backend";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const maxDuration = 90;

const path = "/v2/user/speaking-patterns/real-takes/:takeId";
export const GET = proxyRoute("GET", path, { query: ["guided"], relay: relayLenient(), noStore: true });
export const POST = proxyRoute("POST", path, { relay: relayLenient(), body: "json", noStore: true });
