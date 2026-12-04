import { relayLenient } from "@/app/api/_lib/backend";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

const path = "/v2/user/speaking-patterns/real-takes/:takeId";
export const GET = proxyRoute("GET", path, { relay: relayLenient(), noStore: true });
export const POST = proxyRoute("POST", path, { relay: relayLenient(), body: "json", noStore: true });
